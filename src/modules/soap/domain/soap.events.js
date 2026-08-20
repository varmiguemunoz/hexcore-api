export const SoapEvents = {
  soapNoteCreated: (caseId, organizationId, soapNoteId) => ({
    name: 'soap.noteCreated',
    payload: { caseId, organizationId, soapNoteId }
  }),

  soapNoteUpdated: (caseId, organizationId, soapNoteId) => ({
    name: 'soap.noteUpdated',
    payload: { caseId, organizationId, soapNoteId }
  }),

  soapNoteFinalized: (caseId, organizationId, soapNoteId) => ({
    name: 'soap.noteFinalized',
    payload: { caseId, organizationId, soapNoteId }
  }),

  soapNoteAmended: (caseId, organizationId, soapNoteId) => ({
    name: 'soap.noteAmended',
    payload: { caseId, organizationId, soapNoteId }
  })
};
