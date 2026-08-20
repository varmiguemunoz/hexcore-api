export const PermissionEvents = {
  permissionsAssigned: (roleId, permissionIds) => ({
    name: 'permission.assigned',
    payload: {
      roleId,
      permissionIds
    }
  }),

  permissionsRevoked: (roleId, permissionIds) => ({
    name: 'permission.revoked',
    payload: {
      roleId,
      permissionIds
    }
  })
};
