export const CaseEvents = {
  caseCreated: (caseId, organizationId, meta = {}) => ({
    name: 'case.created',
    payload: { caseId, organizationId, ...meta }
  }),

  caseUpdated: (caseId, organizationId, updatedFields) => ({
    name: 'case.updated',
    payload: { caseId, organizationId, updatedFields }
  }),

  caseArchived: (caseId, organizationId, reason, meta = {}) => ({
    name: 'case.archived',
    payload: { caseId, organizationId, reason, ...meta }
  }),

  caseRestored: (caseId, organizationId, metadata = {}) => ({
    name: 'case.restored',
    payload: { caseId, organizationId, ...metadata }
  }),

  caseStatusChanged: (caseId, organizationId, metadata = {}) => ({
    name: 'case.statusChanged',
    payload: { caseId, organizationId, ...metadata }
  }),

  caseNoteAdded: (caseId, organizationId, noteId) => ({
    name: 'case.noteAdded',
    payload: { caseId, organizationId, noteId }
  }),

  caseFinancialUpdated: (caseId, organizationId) => ({
    name: 'case.financialUpdated',
    payload: { caseId, organizationId }
  }),

  caseDeleted: (caseId, organizationId, metadata = {}) => ({
    name: 'case.deleted',
    payload: { caseId, organizationId, ...metadata }
  })
};
