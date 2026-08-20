export const LeadEvents = {
  leadCreated: (lead) => ({ name: 'lead.created', payload: lead }),
  leadUpdated: (lead) => ({ name: 'lead.updated', payload: lead }),
  leadDeleted: (lead) => ({ name: 'lead.deleted', payload: lead }),
  leadStatusChanged: (data) => ({ name: 'lead.statusChanged', payload: data }),
  leadConverted: (data) => ({ name: 'lead.converted', payload: data }),
  leadContacted: (data) => ({ name: 'lead.contacted', payload: data }),
  leadIdRetrieved: ({ leadId, organizationId, lead }) => ({
    name: 'lead.idRetrieved',
    payload: {
      leadId,
      organizationId,
      lead
    }
  })
};
