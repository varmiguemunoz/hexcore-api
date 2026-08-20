import { formatPartnerPrimaryAddress } from './parse-partner-primary-address.js';

export function formatPartnerContact(contact) {
  if (!contact) return null;
  return {
    id: contact.id,
    firstName: contact.firstName,
    lastName: contact.lastName,
    roleId: contact.roleId,
    role: contact.role ? { id: contact.role.id, code: contact.role.code, name: contact.role.name } : null,
    directPhone: contact.directPhone,
    directEmail: contact.directEmail,
    isPrimary: contact.isPrimary === true,
    createdAt: contact.createdAt,
    updatedAt: contact.updatedAt
  };
}

export function formatPartnerPracticeAreas(junctionRows) {
  if (!Array.isArray(junctionRows)) return [];
  return junctionRows
    .map((row) => row.practiceArea)
    .filter(Boolean)
    .map((area) => ({
      id: area.id,
      code: area.code,
      name: area.name,
      displayOrder: area.displayOrder
    }));
}

export function formatPartnerForApi(partner) {
  if (!partner) return null;
  const practiceAreaIds = (partner.practiceAreas || [])
    .map((row) => row.practiceAreaId ?? row.practiceArea?.id)
    .filter((id) => id != null);

  return {
    ...partner,
    active: partner.deletedAt == null,
    primaryAddress: formatPartnerPrimaryAddress(partner),
    practiceAreaIds,
    practiceAreas: formatPartnerPracticeAreas(partner.practiceAreas),
    contacts: (partner.partnerContacts || []).map(formatPartnerContact)
  };
}
