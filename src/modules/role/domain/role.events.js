export const RoleEvents = {
  roleCreated: (roleId, organizationId) => ({
    name: 'role.created',
    payload: { roleId, organizationId }
  }),

  roleUpdated: (roleId, organizationId, updatedFields) => ({
    name: 'role.updated',
    payload: { roleId, organizationId, updatedFields }
  }),

  roleDeleted: (roleId, organizationId) => ({
    name: 'role.deleted',
    payload: { roleId, organizationId }
  }),

  roleAssignedToUser: (roleId, userId, organizationId, action) => ({
    name: 'role.assignedToUser',
    payload: { roleId, userId, organizationId, action }
  })
};
