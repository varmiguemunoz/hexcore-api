import { RoleNotFoundError, UserNotInOrganizationError } from '../../domain/permission.errors.js';

export class CheckRoleResourceAccessCommand {
  constructor({ permissionRepo }) {
    this._permissionRepo = permissionRepo;
  }

  async execute({ roleId, userId, resource, organizationId }) {
    // `active: true` → `deletedAt: null` handled by repository
    const role = await this._permissionRepo.findRole({
      where: { id: roleId, organizationId, active: true }
    });

    if (!role) throw new RoleNotFoundError();

    if (userId) {
      // `active: true` removed — OrgUser doesn't have active; handled by repository
      const orgUser = await this._permissionRepo.findOrgUser({
        where: { userId, organizationId }
      });

      if (!orgUser) throw new UserNotInOrganizationError();
    }

    // `active: true` and `attributes` removed — RolePermission has neither
    const rolePermissions = await this._permissionRepo.findAllRolePermissions({ roleId });

    const permissionIds = rolePermissions.map((rp) => rp.permissionId);

    if (permissionIds.length === 0) {
      return { roleId, roleName: role.name, resource, hasAccess: false, actions: [], actionCount: 0 };
    }

    // `active` removed — Permission does not have this field
    const permissions = await this._permissionRepo.findPermissionsByIdsAndModule(permissionIds, resource);

    const actions = permissions.map((perm) => ({
      key: perm.key,
      name: perm.name,
      description: perm.description
    }));

    return {
      roleId,
      roleName: role.name,
      resource,
      hasAccess: actions.length > 0,
      actions,
      actionCount: actions.length
    };
  }
}
