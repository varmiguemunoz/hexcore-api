import { CsvImportValidationError, buildSummary, toNullableDateOnly } from '../utils/csv-import.utils.js';

import { parseLeadCsv } from '../parsers/csv-lead.parser.js';
import { validateLeadRow } from '../validators/csv-lead.validator.js';
import { mapLeadRow } from '../mappers/csv-lead.mapper.js';

export class UploadLeadCommand {
  constructor({ leadRepo, leadContactRepo, caseActivityRepo, unitOfWork }) {
    this._leadRepo = leadRepo;
    this._leadContactRepo = leadContactRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ organizationId, userId, file }) {
    const { rows, unknownHeaders } = await parseLeadCsv(file, { maxRows: 1000 });

    let created = 0;
    let updated = 0;
    const totalRows = rows.length;

    const buildWarnings = () =>
      unknownHeaders.length
        ? [{ code: 'UNKNOWN_HEADERS_IGNORED', message: 'Some CSV headers were ignored', headers: unknownHeaders }]
        : [];

    try {
      await this._unitOfWork.run(async (transaction) => {
        for (const item of rows) {
          const { coerced } = validateLeadRow(item, { totalRows, created, updated });
          const { resolvedAssignedTo } = await mapLeadRow({
            rowNumber: item.rowNumber,
            coerced,
            organizationId,
            caseActivityRepo: this._caseActivityRepo,
            counters: { totalRows, created, updated },
            transaction
          });

          const { row } = item;
          const { email, dateOfBirth, statusCode, estimatedValue, priority } = coerced;

          // Resolve statusId via LeadStatus FK
          let statusId = undefined;
          if (statusCode) {
            const leadStatus = await this._leadRepo.findLeadStatusByCode(statusCode);
            if (leadStatus) statusId = leadStatus.id;
          }

          let patient = await this._leadRepo.findPatientByEmail(organizationId, email, { transaction });

          if (!patient) {
            patient = await this._leadRepo.createPatient(
              {
                organizationId,
                firstName: row.firstName,
                middleName: row.middleName || null,
                lastName: row.lastName,
                email,
                phone: row.phone || null,
                dateOfBirth,
                address: row.address || null,
                city: row.city || null,
                state: row.state || null,
                zipCode: row.zipCode || null,
                gender: row.gender || null,
                preferredLanguage: row.preferredLanguage || null,
                preferredContact: row.preferredContact || null,
                emergencyContactName: row.emergencyContactName || null,
                emergencyContactPhone: row.emergencyContactPhone || null,
                emergencyContactRelation: row.emergencyContactRelation || null
              },
              { transaction }
            );

            await this._leadContactRepo.createContact(
              {
                organizationId,
                type: 'personal',
                firstName: row.firstName,
                lastName: row.lastName,
                email,
                phone: row.phone || null,
                address: row.address || null,
                city: row.city || null,
                state: row.state || null,
                zipCode: row.zipCode || null,
                createdFrom: 'lead',
                sourceId: patient.id
              },
              { transaction }
            );
          } else {
            await this._leadRepo.updatePatient(
              patient.id,
              {
                firstName: row.firstName || patient.firstName,
                middleName: row.middleName ?? patient.middleName,
                lastName: row.lastName || patient.lastName,
                phone: row.phone ?? patient.phone,
                dateOfBirth: dateOfBirth || patient.dateOfBirth,
                address: row.address ?? patient.address,
                city: row.city ?? patient.city,
                state: row.state ?? patient.state,
                zipCode: row.zipCode ?? patient.zipCode,
                gender: row.gender ?? patient.gender,
                preferredLanguage: row.preferredLanguage ?? patient.preferredLanguage,
                preferredContact: row.preferredContact ?? patient.preferredContact,
                emergencyContactName: row.emergencyContactName ?? patient.emergencyContactName,
                emergencyContactPhone: row.emergencyContactPhone ?? patient.emergencyContactPhone,
                emergencyContactRelation: row.emergencyContactRelation ?? patient.emergencyContactRelation
              },
              { transaction }
            );
          }

          const existingLead = await this._leadRepo.findExistingLead(organizationId, patient.id, { transaction });

          const leadPayload = {
            organizationId,
            patientId: patient.id,
            notes: row.incidentDescription || null,
            priority,
            assignedIntakeCoordinatorId: resolvedAssignedTo,
            estimatedValue,
            caseType: row.incidentType || null,
            dateOfIncident: toNullableDateOnly(row.incidentDate),
            legalRepresentationStatus: row.legalRepresentationStatus || null
          };

          if (statusId !== undefined) leadPayload.statusId = statusId;

          if (existingLead) {
            await this._leadRepo.updateLead(existingLead.id, leadPayload, { transaction });
            updated += 1;
          } else {
            if (!leadPayload.statusId) {
              const defaultStatus = await this._leadRepo.findLeadStatusByCode('new_lead');
              if (defaultStatus) leadPayload.statusId = defaultStatus.id;
            }
            await this._leadRepo.createLead({ ...leadPayload, createdBy: userId }, { transaction });
            created += 1;
          }
        }
      });
    } catch (error) {
      if (error instanceof CsvImportValidationError) {
        return {
          success: false,
          summary: error.summary || buildSummary({ totalRows, created, updated, failed: 1 }),
          errors: error.errors,
          warnings: buildWarnings()
        };
      }
      throw error;
    }

    return {
      success: true,
      summary: buildSummary({ totalRows, created, updated, failed: 0 }),
      warnings: buildWarnings()
    };
  }
}
