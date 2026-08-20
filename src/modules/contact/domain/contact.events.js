export const ContactEvents = {
  contactCreated: (contactId, organizationId, type) => ({
    name: 'contact.created',
    payload: { contactId, organizationId, type }
  }),
  contactUpdated: (contactId, organizationId) => ({
    name: 'contact.updated',
    payload: { contactId, organizationId }
  }),
  contactDeleted: (contactId, organizationId) => ({
    name: 'contact.deleted',
    payload: { contactId, organizationId }
  }),
  contactInteractionAdded: (contactId, organizationId) => ({
    name: 'contact.interactionAdded',
    payload: { contactId, organizationId }
  })
};
