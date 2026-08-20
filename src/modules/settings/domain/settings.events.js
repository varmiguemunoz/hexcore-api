export const SettingsEvents = {
  organizationSettingsUpdated: (organizationId, updatedFields) => ({
    name: 'settings.organizationUpdated',
    payload: { organizationId, updatedFields }
  }),

  userCreated: (userId, organizationId, invited) => ({
    name: 'settings.userCreated',
    payload: { userId, organizationId, invited }
  }),

  userUpdated: (userId, organizationId, updatedFields) => ({
    name: 'settings.userUpdated',
    payload: { userId, organizationId, updatedFields }
  }),

  userDeleted: (userId, organizationId) => ({
    name: 'settings.userDeleted',
    payload: { userId, organizationId }
  }),

  userStatusChanged: (userId, organizationId, oldStatus, newStatus) => ({
    name: 'settings.userStatusChanged',
    payload: { userId, organizationId, oldStatus, newStatus }
  }),

  userInvitationResent: (userId, organizationId) => ({
    name: 'settings.userInvitationResent',
    payload: { userId, organizationId }
  })
};
