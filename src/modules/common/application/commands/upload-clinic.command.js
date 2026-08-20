import {
  CsvImportValidationError,
  buildSummary,
  findUnknownHeaders,
  parseCsvFile,
  resolveAliases,
  rowToObject,
  validateRequiredFields
} from '../utils/csv-import.utils.js';
import { validateClinicCsvFieldLengths } from '../../../clinic/domain/clinic-csv.validation.js';
import {
  isAllowedClinicLocationTypeInput,
  normalizeClinicPersistFields
} from '../../../clinic/domain/clinic.normalizer.js';

const CLINIC_HEADER_ALIASES = {
  providerName: ['provider_name'],
  hours: [],
  phone: [],
  email: [],
  note: ['notes'],
  locationName: ['location_name'],
  locationType: ['location_type'],
  address1: ['address_1', 'address'],
  address2: ['address_2'],
  city: [],
  state: [],
  zip: ['zipcode', 'zip_code', 'postal_code'],
  country: []
};

const REQUIRED_FIELDS = ['providerName', 'locationName', 'locationType', 'address1', 'city', 'state', 'zip'];

export class UploadClinicCommand {
  constructor({ clinicRepo, unitOfWork }) {
    this._clinicRepo = clinicRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ organizationId, userId, file }) {
    const parsed = await parseCsvFile(file, { maxRows: 1000 });
    const unknownHeaders = findUnknownHeaders(parsed.headers, CLINIC_HEADER_ALIASES);

    let created = 0;
    let updated = 0;
    const totalRows = parsed.rows.length;

    try {
      await this._unitOfWork.run(async (transaction) => {
        for (const item of parsed.rows) {
          const rawRow = rowToObject(parsed.headers, item.cells);
          const row = resolveAliases(rawRow, CLINIC_HEADER_ALIASES);
          const rowErrors = [
            ...validateRequiredFields(row, REQUIRED_FIELDS, item.rowNumber),
            ...validateClinicCsvFieldLengths(row, item.rowNumber)
          ];

          if (rowErrors.length) {
            throw new CsvImportValidationError(rowErrors, buildSummary({ totalRows, created, updated, failed: 1 }));
          }

          const existingClinic = await this._clinicRepo.findClinicByLocationAndName(
            organizationId,
            row.locationName.trim(),
            row.providerName.trim(),
            { transaction }
          );

          if (row.email) {
            const duplicatedEmail = await this._clinicRepo.findClinicByEmailIlike(
              organizationId,
              row.email.trim(),
              existingClinic?.id ?? null,
              { transaction }
            );

            if (duplicatedEmail) {
              throw new CsvImportValidationError(
                [
                  {
                    row: item.rowNumber,
                    field: 'email',
                    code: 'EMAIL_CONFLICT',
                    message: 'email already exists in organization'
                  }
                ],
                buildSummary({ totalRows, created, updated, failed: 1 })
              );
            }
          }

          if (!isAllowedClinicLocationTypeInput(row.locationType)) {
            throw new CsvImportValidationError(
              [
                {
                  row: item.rowNumber,
                  field: 'locationType',
                  code: 'INVALID_LOCATION_TYPE',
                  message: `Invalid locationType "${row.locationType}". Expected owned or affiliated.`
                }
              ],
              buildSummary({ totalRows, created, updated, failed: 1 })
            );
          }

          const clinicPayload = normalizeClinicPersistFields({
            organizationId,
            providerName: row.providerName.trim(),
            hours: row.hours || null,
            phone: row.phone || null,
            email: row.email || null,
            note: row.note || null,
            locationName: row.locationName.trim(),
            locationType: row.locationType.trim(),
            address1: row.address1,
            address2: row.address2 || null,
            city: row.city,
            state: row.state,
            zip: row.zip,
            country: row.country || 'US'
          });

          if (existingClinic) {
            await this._clinicRepo.updateClinic(
              { ...clinicPayload, updatedBy: userId },
              { where: { id: existingClinic.id, organizationId }, transaction }
            );
            await this._clinicRepo.updateLinkedContact({
              clinicId: existingClinic.id,
              organizationId,
              fields: clinicPayload,
              transaction
            });
            updated += 1;
          } else {
            const newClinic = await this._clinicRepo.createClinic(
              {
                ...clinicPayload,
                status: 'active',
                createdBy: userId
              },
              { transaction }
            );

            await this._clinicRepo.createLinkedContact(
              {
                organizationId,
                providerName: clinicPayload.providerName || clinicPayload.locationName,
                email: clinicPayload.email,
                phone: clinicPayload.phone,
                address1: clinicPayload.address1,
                address2: clinicPayload.address2,
                city: clinicPayload.city,
                state: clinicPayload.state,
                zip: clinicPayload.zip,
                clinicId: newClinic.id
              },
              { transaction }
            );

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
          warnings: unknownHeaders.length
            ? [{ code: 'UNKNOWN_HEADERS_IGNORED', message: 'Some CSV headers were ignored', headers: unknownHeaders }]
            : []
        };
      }
      throw error;
    }

    return {
      success: true,
      summary: buildSummary({ totalRows, created, updated, failed: 0 }),
      warnings: unknownHeaders.length
        ? [{ code: 'UNKNOWN_HEADERS_IGNORED', message: 'Some CSV headers were ignored', headers: unknownHeaders }]
        : []
    };
  }
}
