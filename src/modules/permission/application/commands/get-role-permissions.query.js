import { RoleNotFoundError } from '../../domain/permission.errors.js';

export class GetRolePermissionsQuery {
  constructor({ permissionRepo }) {
    this._permissionRepo = permissionRepo;
  }

  async execute({ roleId, organizationId }) {
    // `active: true` → `deletedAt: null` handled by repository
    const role = await this._permissionRepo.findRole({
      where: { id: roleId, organizationId, active: true }
    });

    if (!role) throw new RoleNotFoundError('Role not found');

    // `active: true` and `attributes` removed — RolePermission has neither
    const rolePermissions = await this._permissionRepo.findAllRolePermissions({
      roleId
    });

    const permissionIds = rolePermissions.map((rp) => rp.permissionId);
    if (permissionIds.length === 0) return [];

    // `active` removed — Permission does not have this field
    const permissions = await this._permissionRepo.findPermissionsByIds(permissionIds);

    return permissions;
  }
}
