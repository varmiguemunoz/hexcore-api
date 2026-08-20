import { parsePartnerPrimaryAddress } from './parse-partner-primary-address.js';

const PARTNER_TYPES = new Set(['law_firm', 'medical_clinic', 'other']);
const RELATIONSHIP_STATUSES = new Set(['prospect', 'active', 'inactive', 'blacklisted']);
const REFERRAL_DIRECTIONS = new Set(['inbound', 'outbound', 'bi_directional']);

export function normalizePartnerType(value) {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  if (PARTNER_TYPES.has(key)) return key;
  if (key === 'lawfirm' || key === 'law') return 'law_firm';
  if (key === 'medical' || key === 'clinic') return 'medical_clinic';
  return 'other';
}

export function normalizeRelationshipStatus(value) {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-/]+/g, '_');
  if (RELATIONSHIP_STATUSES.has(key)) return key;
  if (key.includes('prospect') || key.includes('target')) return 'prospect';
  if (key === 'active') return 'active';
  if (key === 'inactive') return 'inactive';
  if (key === 'blacklisted') return 'blacklisted';
  return 'prospect';
}

export function normalizeReferralDirection(value) {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  if (REFERRAL_DIRECTIONS.has(key)) return key;
  if (key.includes('bi')) return 'bi_directional';
  if (key.includes('out')) return 'outbound';
  return 'inbound';
}

const PARTNER_SCALAR_FIELDS = new Set([
  'organizationId',
  'partnerType',
  'organizationName',
  'relationshipStatus',
  'relationshipOwnerId',
  'referralDirection',
  'mainPhone',
  'faxNumber',
  'generalEmail',
  'websiteUrl',
  'addressLine1',
  'addressLine2',
  'city',
  'state',
  'zipCode',
  'onboardingDate',
  'lastInteractionDate',
  'internalNotes',
  'createdBy',
  'updatedBy'
]);

export function pickPartnerScalars(source) {
  return Object.fromEntries(Object.entries(source).filter(([key]) => PARTNER_SCALAR_FIELDS.has(key)));
}

export function buildPartnerWritePayload(input) {
  const {
    primaryAddress,
    contacts: _contacts,
    practiceAreaIds: _practiceAreaIds,
    practiceAreas: _practiceAreas,
    active: _active,
    billingAddressSameAsPrimary: _billing,
    firmSize: _firmSize,
    referralAgreementStatus: _referralAgreement,
    commissionSplit: _commission,
    createContact: _createContact,
    ...rest
  } = input;

  const parsedAddress = primaryAddress !== undefined ? parsePartnerPrimaryAddress(primaryAddress) : {};

  const payload = pickPartnerScalars({
    ...rest,
    ...(primaryAddress !== undefined ? parsedAddress : {}),
    generalEmail:
      rest.generalEmail !== undefined && rest.generalEmail !== null
        ? String(rest.generalEmail).trim().toLowerCase()
        : rest.generalEmail,
    mainPhone: rest.mainPhone !== undefined ? String(rest.mainPhone).trim() : rest.mainPhone,
    websiteUrl: rest.websiteUrl !== undefined ? (rest.websiteUrl === '' ? null : rest.websiteUrl) : undefined
  });

  return payload;
}

export function normalizePracticeAreaIds(practiceAreaIds, practiceAreas) {
  if (Array.isArray(practiceAreaIds) && practiceAreaIds.length > 0) {
    return [...new Set(practiceAreaIds.map(Number).filter(Number.isInteger))];
  }
  return [];
}
