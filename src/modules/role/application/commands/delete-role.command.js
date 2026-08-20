import { CanonicalRoleImmutableError, RoleNotFoundError } from '../../domain/role.errors.js';
import { RoleEvents } from '../../domain/role.events.js';
import { isCanonicalRoleKey, normalizeRoleKey } from '../../../../shared/constants/rbac.roles.js';

export class DeleteRoleCommand {
  constructor({ roleRepo, eventBus }) {
    this._roleRepo = roleRepo;
    this._eventBus = eventBus;
  }

  async execute({ roleId, organizationId }) {
    // `active: true` → `deletedAt: null` handled by repository
    const role = await this._roleRepo.findOne({
      where: { id: roleId, organizationId }
    });

    if (!role) throw new RoleNotFoundError();

    if (isCanonicalRoleKey(normalizeRoleKey(role.name))) {
      throw new CanonicalRoleImmutableError('Canonical RBAC roles cannot be deleted.');
    }

    // `active: false` → `deletedAt: new Date()` — handled by repository.update()
    await this._roleRepo.update({ active: false }, { where: { id: roleId, organizationId } });

    await this._eventBus.publish(RoleEvents.roleDeleted(roleId, organizationId));
  }
}
