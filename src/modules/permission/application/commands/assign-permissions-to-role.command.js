import {
  CanonicalRolePermissionUpdateNotAllowedError,
  PermissionNotFoundError,
  RoleNotFoundError
} from '../../domain/permission.errors.js';
import { PermissionEvents } from '../../domain/permission.events.js';
import { isCanonicalRoleKey, normalizeRoleKey } from '../../../../shared/constants/rbac.roles.js';

export class AssignPermissionsToRoleCommand {
  constructor({ permissionRepo, eventBus, unitOfWork, sessionAdapter }) {
    this._permissionRepo = permissionRepo;
    this._eventBus = eventBus;
    this._unitOfWork = unitOfWork;
    this._sessionAdapter = sessionAdapter;
  }

  async execute({ roleId, permissionIds, organizationId, userId }) {
    // `active: true` → `deletedAt: null` handled by repository
    const role = await this._permissionRepo.findRole({
      where: { id: roleId, organizationId, active: true }
    });

    if (!role) throw new RoleNotFoundError();
    if (isCanonicalRoleKey(normalizeRoleKey(role.name))) {
      throw new CanonicalRolePermissionUpdateNotAllowedError();
    }

    // `active` removed — Permission does not have this field
    const permissions = await this._permissionRepo.findPermissionsByIds(permissionIds);
    if (permissions.length !== permissionIds.length) throw new PermissionNotFoundError();

    await this._unitOfWork.run(async (transaction) => {
      await this._permissionRepo.destroyRolePermissions({ roleId }, { transaction });

      if (permissionIds.length > 0) {
        const rolePermissions = permissionIds.map((permissionId) => ({
          roleId,
          permissionId,
          grantedBy: userId
          // `active: true` removed — RolePermission does not have this field
        }));

        await this._permissionRepo.bulkCreateRolePermissions(rolePermissions, { transaction });
      }
    });

    await this._eventBus.publish(PermissionEvents.permissionsAssigned(roleId, permissionIds));

    const orgUsers = await this._permissionRepo.findOrgUsersByRoleId({ organizationId, roleId });
    if (this._sessionAdapter?.deleteSessionsByUserId) {
      for (const orgUser of orgUsers) {
        await this._sessionAdapter.deleteSessionsByUserId(orgUser.userId);
      }
    }

    return { roleId, assignedPermissions: permissionIds };
  }
}
