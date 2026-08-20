import { CanonicalRolePermissionUpdateNotAllowedError, RoleNotFoundError } from '../../domain/permission.errors.js';
import { PermissionEvents } from '../../domain/permission.events.js';
import { isCanonicalRoleKey, normalizeRoleKey } from '../../../../shared/constants/rbac.roles.js';

export class RevokePermissionsFromRoleCommand {
  constructor({ permissionRepo, eventBus, unitOfWork, sessionAdapter }) {
    this._permissionRepo = permissionRepo;
    this._eventBus = eventBus;
    this._unitOfWork = unitOfWork;
    this._sessionAdapter = sessionAdapter;
  }

  async execute({ roleId, permissionIds, organizationId }) {
    // `active: true` → `deletedAt: null` handled by repository
    const role = await this._permissionRepo.findRole({
      where: { id: roleId, organizationId, active: true }
    });

    if (!role) throw new RoleNotFoundError();
    if (isCanonicalRoleKey(normalizeRoleKey(role.name))) {
      throw new CanonicalRolePermissionUpdateNotAllowedError();
    }

    await this._unitOfWork.run(async (transaction) => {
      if (permissionIds.length > 0) {
        await this._permissionRepo.destroyRolePermissionsByPermissionIds({ roleId, permissionIds }, { transaction });
      }
    });

    await this._eventBus.publish(PermissionEvents.permissionsRevoked(roleId, permissionIds));

    const orgUsers = await this._permissionRepo.findOrgUsersByRoleId({ organizationId, roleId });
    if (this._sessionAdapter?.deleteSessionsByUserId) {
      for (const orgUser of orgUsers) {
        await this._sessionAdapter.deleteSessionsByUserId(orgUser.userId);
      }
    }

    return { roleId, revokedPermissions: permissionIds };
  }
}
