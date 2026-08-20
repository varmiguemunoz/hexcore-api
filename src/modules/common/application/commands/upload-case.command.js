import { CsvImportValidationError, buildSummary } from '../utils/csv-import.utils.js';
import { isCaseNumberConflict } from '../../../../shared/errors/case-number-conflict.js';
import { parseCaseCsv } from '../parsers/csv-case.parser.js';
import { validateCaseRow } from '../validators/csv-case.validator.js';
import { mapCaseRow } from '../mappers/csv-case.mapper.js';

const MAX_CASE_NUMBER_RETRIES = 3;

export class UploadCaseCommand {
  constructor({ caseRepo, caseWriteSupportRepo, caseActivityRepo, unitOfWork }) {
    this._caseRepo = caseRepo;
    this._caseWriteSupportRepo = caseWriteSupportRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ organizationId, userId, file }) {
    const { rows, unknownHeaders } = await parseCaseCsv(file, { maxRows: 1000 });

    let created = 0;
    let updated = 0;
    const totalRows = rows.length;
    const errors = [];
    const seenEmails = new Set();

    const buildWarnings = () =>
      unknownHeaders.length
        ? [{ code: 'UNKNOWN_HEADERS_IGNORED', message: 'Some CSV headers were ignored', headers: unknownHeaders }]
        : [];

    try {
      for (const item of rows) {
        const { errors: rowErrors, coerced } = validateCaseRow(item);

        if (coerced.email && seenEmails.has(coerced.email)) {
          rowErrors.push({
            row: item.rowNumber,
            field: 'email',
            code: 'DUPLICATE_EMAIL_IN_FILE',
            message: 'email is duplicated in CSV; only the first record was imported'
          });
        }
        if (coerced.email) seenEmails.add(coerced.email);

        if (rowErrors.length) {
          errors.push(...rowErrors.map((e) => ({ ...e, row: item.rowNumber })));
          continue;
        }

        // Pre-generate the case number outside the transaction
        const csvCaseNumber = item.row?.caseNumber || null;
        let preGeneratedCaseNumber = csvCaseNumber
          ? null
          : await this._caseWriteSupportRepo.generateCaseNumber(organizationId);

        let rowProcessed = false;
        for (let attempt = 0; attempt < MAX_CASE_NUMBER_RETRIES; attempt++) {
          try {
            await this._unitOfWork.run(async (transaction) => {
              const { errors: mapErrors, payload } = await mapCaseRow({
                row: item.row,
                coerced,
                organizationId,
                caseActivityRepo: this._caseActivityRepo,
                caseWriteSupportRepo: this._caseWriteSupportRepo,
                transaction
              });

              if (mapErrors.length) {
                errors.push(...mapErrors.map((e) => ({ ...e, row: item.rowNumber })));
                return;
              }

              const { row } = item;
              const { resolvedAssignedTo, resolvedReferralPartnerId, resolvedLeadId, incidentDate, caseNumber } =
                payload;
              const { dateOfBirth, caseStatusCode } = coerced;
              const email = coerced.email;

              // Resolve statusId via CaseStatus FK
              let statusId = undefined;
              if (caseStatusCode) {
                const caseStatus = await this._caseRepo.findCaseStatusByCode(caseStatusCode);
                if (caseStatus) statusId = caseStatus.id;
              }

              const { record: patient } = await this._caseWriteSupportRepo.findOrCreatePatient({
                organizationId,
                email,
                patientData: {
                  firstName: row.firstName,
                  middleName: row.middleName || null,
                  lastName: row.lastName,
                  email,
                  phone: row.phone || null,
                  dateOfBirth: dateOfBirth || null,
                  gender: row.gender || null,
                  preferredLanguage: row.preferredLanguage || null,
                  preferredContact: row.preferredContact || null,
                  emergencyContactName: row.emergencyContactName || null,
                  emergencyContactPhone: row.emergencyContactPhone || null,
                  emergencyContactRelation: row.emergencyContactRelation || null,
                  address: row.address || null,
                  city: row.city || null,
                  state: row.state || null,
                  zipCode: row.zipCode || null
                },
                transaction
              });

              const existingCase = await this._caseWriteSupportRepo.findCaseForUpsert(
                { organizationId, caseNumber, leadId: resolvedLeadId, incidentDate },
                { transaction }
              );

              const casePayload = {
                organizationId,
                patientId: patient.id,
                caseNumber: caseNumber || null,
                caseDescription: row.description || row.caseDescription || '',
                incidentDate,
                caseType: row.incidentType || row.caseType || null,
                originalLeadId: resolvedLeadId || null,
                assignedToId: resolvedAssignedTo,
                referralPartnerId: resolvedReferralPartnerId,
                notes: row.notes || null,
                totalAmountBilled: row.totalBilled || null,
                amountAgreed: row.amountAgreed || null,
                amountPaid: row.amountPaid || null,
                outstandingBalance: row.outstandingBalance || null,
                lienLopType: row.lienType || null, // `lienType` → `lienLopType`
                lienStatus: row.lienStatus || null,
                legalNotes: row.legalNotes || null
              };

              if (statusId !== undefined) {
                casePayload.statusId = statusId;
              } else if (!existingCase) {
                const defaultStatus = await this._caseRepo.findCaseStatusByCode('new_case');
                if (defaultStatus) casePayload.statusId = defaultStatus.id;
              }

              if (existingCase) {
                const updatePayload = { ...casePayload };
                delete updatePayload.organizationId;
                delete updatePayload.patientId;
                delete updatePayload.caseNumber;
                await this._caseWriteSupportRepo.updateCase(existingCase, updatePayload, { transaction });
                updated += 1;
                return;
              }

              const nextCaseNumber = casePayload.caseNumber || preGeneratedCaseNumber;
              await this._caseRepo.createCase(
                { ...casePayload, caseNumber: nextCaseNumber, createdBy: userId },
                { transaction }
              );
              created += 1;
            });
            rowProcessed = true;
            break;
          } catch (err) {
            if (attempt < MAX_CASE_NUMBER_RETRIES - 1 && isCaseNumberConflict(err)) {
              preGeneratedCaseNumber = await this._caseWriteSupportRepo.generateCaseNumber(organizationId);
              continue;
            }
            if (isCaseNumberConflict(err)) {
              errors.push({
                row: item.rowNumber,
                code: 'CASE_NUMBER_CONFLICT',
                message: 'Could not assign a unique case number after retries; row skipped'
              });
              rowProcessed = true;
              break;
            }
            throw err;
          }
        }
        if (!rowProcessed) break;
      }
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

    const failed = new Set(errors.map((e) => e.row)).size;

    if (errors.length) {
      return {
        success: created + updated > 0,
        summary: buildSummary({ totalRows, created, updated, failed }),
        errors,
        warnings: buildWarnings()
      };
    }

    return {
      success: true,
      summary: buildSummary({ totalRows, created, updated, failed: 0 }),
      warnings: buildWarnings()
    };
  }
}
