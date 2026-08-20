import { CanonicalRoleImmutableError, RoleNotFoundError, RoleAlreadyExistsError } from '../../domain/role.errors.js';
import { RoleEvents } from '../../domain/role.events.js';
import { isCanonicalRoleKey, normalizeRoleKey } from '../../../../shared/constants/rbac.roles.js';

export class UpdateRoleCommand {
  constructor({ roleRepo, eventBus }) {
    this._roleRepo = roleRepo;
    this._eventBus = eventBus;
  }

  async execute({ roleId, organizationId, userId, ...updates }) {
    // `active: true` → `deletedAt: null` handled by repository
    const role = await this._roleRepo.findOne({
      where: { id: roleId, organizationId }
    });

    if (!role) throw new RoleNotFoundError();

    const currentRoleKey = normalizeRoleKey(role.name);
    if (!isCanonicalRoleKey(currentRoleKey)) {
      throw new CanonicalRoleImmutableError('Legacy/custom roles are immutable under canonical RBAC policy.');
    }

    if (
      (updates.name && normalizeRoleKey(updates.name) !== currentRoleKey) ||
      updates.isDefault !== undefined ||
      updates.isPortalAdmin !== undefined
    ) {
      throw new CanonicalRoleImmutableError('Canonical role identity cannot be modified.');
    }

    if (updates.name && updates.name !== role.name) {
      const existingRole = await this._roleRepo.findOneExcluding({
        where: { name: updates.name, organizationId },
        excludeId: roleId
      });

      if (existingRole) throw new RoleAlreadyExistsError();
    }

    await this._roleRepo.update({ ...updates, updatedBy: userId }, { where: { id: roleId, organizationId } });

    const updatedRole = await this._roleRepo.findOne({
      where: { id: roleId }
    });

    await this._eventBus.publish(RoleEvents.roleUpdated(roleId, organizationId, Object.keys(updates)));

    return updatedRole;
  }
}
