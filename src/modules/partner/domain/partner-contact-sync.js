import { PartnerContactValidationError, PartnerInvalidPracticeAreasError } from './partner.errors.js';
import { normalizePracticeAreaIds } from './partner-payload.js';

export async function assertPracticeAreasAllowed(partnerType, practiceAreaIds) {
  const ids = normalizePracticeAreaIds(practiceAreaIds);
  if (ids.length > 0 && partnerType !== 'law_firm') {
    throw new PartnerInvalidPracticeAreasError();
  }
  return ids;
}

export async function validatePracticeAreaIds(repo, practiceAreaIds, opts = {}) {
  const ids = normalizePracticeAreaIds(practiceAreaIds);
  if (ids.length === 0) return ids;
  const found = await repo.findPracticeAreasByIds(ids, opts);
  if (found.length !== ids.length) {
    throw new PartnerInvalidPracticeAreasError('One or more practice area IDs are invalid or inactive.');
  }
  return ids;
}

export function normalizeContactsInput(contacts) {
  if (!Array.isArray(contacts)) return [];
  return contacts.filter(Boolean).map((c) => ({
    firstName: String(c.firstName || '').trim(),
    lastName: String(c.lastName || '').trim(),
    roleId: Number(c.roleId),
    directPhone: c.directPhone ? String(c.directPhone).trim() : null,
    directEmail: c.directEmail ? String(c.directEmail).trim().toLowerCase() : null,
    isPrimary: c.isPrimary === true
  }));
}

export async function assertContactsValid(repo, contacts, opts = {}) {
  const normalized = normalizeContactsInput(contacts);
  if (normalized.length === 0) return normalized;

  for (const contact of normalized) {
    if (!contact.firstName || !contact.lastName) {
      throw new PartnerContactValidationError('Each contact requires first and last name.');
    }
    if (!Number.isInteger(contact.roleId) || contact.roleId <= 0) {
      throw new PartnerContactValidationError('Each contact requires a valid roleId.');
    }
    const role = await repo.findPartnerContactRoleById(contact.roleId, opts);
    if (!role) {
      throw new PartnerContactValidationError(`Partner contact role ${contact.roleId} was not found.`);
    }
  }

  const primaryCount = normalized.filter((c) => c.isPrimary).length;
  if (primaryCount > 1) {
    throw new PartnerContactValidationError('Only one primary contact is allowed per partner.');
  }

  return normalized;
}
