import { CanonicalRoleImmutableError, RoleAlreadyExistsError } from '../../domain/role.errors.js';
import { RoleEvents } from '../../domain/role.events.js';
import {
  getRoleDefinitionByKey,
  isCanonicalRoleKey,
  normalizeRoleKey
} from '../../../../shared/constants/rbac.roles.js';

export class CreateRoleCommand {
  constructor({ roleRepo, eventBus }) {
    this._roleRepo = roleRepo;
    this._eventBus = eventBus;
  }

  async execute({ organizationId, userId, name, description, isDefault }) {
    // `isPortalAdmin` removed — not in Role schema
    const canonicalName = normalizeRoleKey(name);
    if (!isCanonicalRoleKey(canonicalName)) {
      throw new CanonicalRoleImmutableError('Only canonical roles owner|manager|member|viewer are allowed.');
    }

    // `active: true` → `deletedAt: null` — handled by repository
    const existingRole = await this._roleRepo.findOne({
      where: { name: canonicalName, organizationId }
    });

    if (existingRole) throw new RoleAlreadyExistsError();

    const roleDefinition = getRoleDefinitionByKey(canonicalName);

    const createdRole = await this._roleRepo.create({
      name: canonicalName,
      description: description ?? roleDefinition?.description,
      isDefault: isDefault ?? canonicalName === 'member',
      organizationId,
      createdBy: userId
    });

    await this._eventBus.publish(RoleEvents.roleCreated(createdRole.id, organizationId));

    return createdRole;
  }
}
