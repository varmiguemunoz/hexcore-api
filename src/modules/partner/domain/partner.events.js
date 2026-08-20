export const PartnerEvents = {
  partnerCreated: (partner) => ({ name: 'partner.created', payload: partner }),
  partnerUpdated: (partner, meta = {}) => ({ name: 'partner.updated', payload: { ...partner, ...meta } }),
  partnerDeleted: (partner) => ({ name: 'partner.deleted', payload: partner }),
  partnerOrganizationUpdated: (partner) => ({ name: 'partner.organizationUpdated', payload: partner })
};
