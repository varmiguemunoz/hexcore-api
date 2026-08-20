import {
  CsvImportValidationError,
  buildSummary,
  findUnknownHeaders,
  parseCsvFile,
  resolveAliases,
  rowToObject,
  toNullableInt,
  validateRequiredFields
} from '../utils/csv-import.utils.js';
import {
  buildPartnerWritePayload,
  normalizePartnerType,
  normalizeReferralDirection,
  normalizeRelationshipStatus
} from '../../../partner/domain/partner-payload.js';

const PARTNER_HEADER_ALIASES = {
  partnerType: ['partner_type'],
  organizationName: ['organization_name', 'name'],
  relationshipStatus: ['relationship_status'],
  relationshipOwnerId: ['relationship_owner_id', 'owner_id'],
  referralDirection: ['referral_direction'],
  mainPhone: ['main_phone', 'phone'],
  faxNumber: ['fax_number'],
  generalEmail: ['general_email', 'email'],
  addressLine1: ['address_line_1', 'primary_address', 'primaryAddress', 'address'],
  addressLine2: ['address_line_2'],
  city: [],
  state: [],
  zipCode: ['zip', 'zip_code', 'postal_code'],
  onboardingDate: ['onboarding_date'],
  lastInteractionDate: ['last_interaction_date'],
  internalNotes: ['internal_notes']
};

const REQUIRED_FIELDS = ['partnerType', 'organizationName', 'mainPhone', 'generalEmail'];

export class UploadPartnerCommand {
  constructor({ partnerRepo, caseActivityRepo, unitOfWork }) {
    this._partnerRepo = partnerRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ organizationId, userId, file }) {
    const parsed = await parseCsvFile(file, { maxRows: 1000 });
    const unknownHeaders = findUnknownHeaders(parsed.headers, PARTNER_HEADER_ALIASES);

    let created = 0;
    let updated = 0;
    const totalRows = parsed.rows.length;

    try {
      await this._unitOfWork.run(async (transaction) => {
        const opts = { transaction };

        for (const item of parsed.rows) {
          const rawRow = rowToObject(parsed.headers, item.cells);
          const row = resolveAliases(rawRow, PARTNER_HEADER_ALIASES);
          const rowErrors = validateRequiredFields(row, REQUIRED_FIELDS, item.rowNumber);

          const relationshipOwnerId = toNullableInt(row.relationshipOwnerId) || userId;
          if (row.relationshipOwnerId && Number.isNaN(toNullableInt(row.relationshipOwnerId))) {
            rowErrors.push({
              row: item.rowNumber,
              field: 'relationshipOwnerId',
              code: 'INVALID_INTEGER',
              message: 'relationshipOwnerId must be a valid integer'
            });
          }

          const owner = await this._caseActivityRepo.findActiveUserById({ id: relationshipOwnerId }, opts);
          if (!owner) {
            rowErrors.push({
              row: item.rowNumber,
              field: 'relationshipOwnerId',
              code: 'INVALID_OWNER',
              message: 'relationshipOwnerId is invalid'
            });
          }

          if (owner) {
            const orgUser = await this._caseActivityRepo.findOrganizationUserByID(
              { userId: relationshipOwnerId, organizationId },
              opts
            );
            if (!orgUser) {
              rowErrors.push({
                row: item.rowNumber,
                field: 'relationshipOwnerId',
                code: 'INVALID_OWNER',
                message: 'relationshipOwnerId is invalid for this organization'
              });
            }
          }

          if (rowErrors.length) {
            throw new CsvImportValidationError(rowErrors, buildSummary({ totalRows, created, updated, failed: 1 }));
          }

          const existingPartner = await this._partnerRepo.findExistingPartnerByName(
            organizationId,
            row.organizationName.trim(),
            opts
          );

          const partnerPayload = buildPartnerWritePayload({
            organizationId,
            partnerType: normalizePartnerType(row.partnerType),
            organizationName: row.organizationName.trim(),
            relationshipStatus: normalizeRelationshipStatus(row.relationshipStatus),
            relationshipOwnerId,
            referralDirection: normalizeReferralDirection(row.referralDirection),
            mainPhone: row.mainPhone,
            faxNumber: row.faxNumber || null,
            generalEmail: row.generalEmail,
            websiteUrl: row.websiteUrl || null,
            addressLine1: row.addressLine1 || null,
            addressLine2: row.addressLine2 || null,
            city: row.city || null,
            state: row.state || null,
            zipCode: row.zipCode || null,
            onboardingDate: row.onboardingDate || null,
            lastInteractionDate: row.lastInteractionDate || null,
            internalNotes: row.internalNotes || null
          });

          if (existingPartner) {
            await this._partnerRepo.updatePartner(
              existingPartner.id,
              organizationId,
              { ...partnerPayload, updatedBy: userId },
              opts
            );
            updated += 1;
          } else {
            await this._partnerRepo.createPartner({ ...partnerPayload, createdBy: userId }, opts);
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
