export const OrganizationEvents = {
  organizationCreated: (org) => ({
    name: 'organization.created',
    payload: {
      organizationId: org.id,
      companyName: org.companyName,
      ownerId: org.ownerId
    }
  }),

  organizationUpdated: (org) => ({
    name: 'organization.updated',
    payload: {
      organizationId: org.id,
      companyName: org.companyName,
      ownerId: org.ownerId
    }
  }),

  organizationDeleted: (orgId, meta = {}) => ({
    name: 'organization.deleted',
    payload: {
      organizationId: orgId,
      ...meta
    }
  })
};
