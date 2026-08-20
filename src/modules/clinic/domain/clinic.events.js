export const ClinicEvents = {
  clinicCreated: (clinicId, organizationId, meta = {}) => ({
    name: 'clinic.created',
    payload: { clinicId, organizationId, ...meta }
  }),

  clinicUpdated: (clinicId, organizationId, meta = {}) => ({
    name: 'clinic.updated',
    payload: { clinicId, organizationId, ...meta }
  }),

  clinicDeleted: (clinicId, organizationId, meta = {}) => ({
    name: 'clinic.deleted',
    payload: { clinicId, organizationId, ...meta }
  }),

  clinicProviderUpdated: (clinicId, organizationId) => ({
    name: 'clinic.providerUpdated',
    payload: { clinicId, organizationId }
  })
};
