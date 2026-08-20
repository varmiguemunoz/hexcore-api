import {
  LastOwnerProtectionError,
  OwnerAssignmentNotAllowedError,
  RoleNotFoundError,
  UserNotFoundError
} from '../../domain/role.errors.js';
import { RoleEvents } from '../../domain/role.events.js';
import { normalizeRoleKey } from '../../../../shared/constants/rbac.roles.js';

export class AssignRoleToUserCommand {
  constructor({ roleRepo, userRepo, orgUserRepo, eventBus, sessionAdapter }) {
    this._roleRepo = roleRepo;
    this._userRepo = userRepo;
    this._orgUserRepo = orgUserRepo;
    this._eventBus = eventBus;
    this._sessionAdapter = sessionAdapter;
  }

  async execute({ roleId, targetUserId, organizationId, actingUserId }) {
    // `active: true` → `deletedAt: null` handled by repository
    const role = await this._roleRepo.findOne({
      where: { id: roleId, organizationId }
    });

    if (!role) throw new RoleNotFoundError('Role not found for the selected organization');

    // `active: true` → `status: 'active'` handled by UserRepository
    const targetUser = await this._userRepo.findOne({
      where: { id: targetUserId, active: true }
    });

    if (!targetUser) throw new UserNotFoundError();

    // `active: true` removed — OrgUser doesn't have active; handled by repository
    const actingMembership = await this._orgUserRepo.findOne({
      where: { organizationId, userId: actingUserId }
    });
    const actingRole = actingMembership
      ? await this._roleRepo.findOne({ where: { id: actingMembership.roleId } })
      : null;

    const actingRoleKey = normalizeRoleKey(actingRole?.name);
    const targetRoleKey = normalizeRoleKey(role.name);

    if (targetRoleKey === 'owner' && actingRoleKey !== 'owner') {
      throw new OwnerAssignmentNotAllowedError();
    }

    // `active: true` removed — OrgUser doesn't have active
    const existingMembership = await this._orgUserRepo.findOne({
      where: { organizationId, userId: targetUserId }
    });

    let action;

    if (existingMembership) {
      if (existingMembership.roleId === roleId) {
        action = 'no-op';
      } else {
        const previousRole = await this._roleRepo.findOne({
          where: { id: existingMembership.roleId }
        });
        const previousRoleKey = normalizeRoleKey(previousRole?.name);

        if (previousRoleKey === 'owner' && targetRoleKey !== 'owner') {
          const ownerRole = await this._roleRepo.findOne({
            where: { organizationId, name: 'owner' }
          });
          const ownerCount = ownerRole
            ? await this._orgUserRepo.count({
                where: { organizationId, roleId: ownerRole.id, inviteStatus: 'accepted' }
              })
            : 0;

          if (ownerCount <= 1) throw new LastOwnerProtectionError();
        }

        await this._orgUserRepo.update({ roleId, invitedBy: actingUserId }, { where: { id: existingMembership.id } });
        action = 'updated';
      }
    } else {
      await this._orgUserRepo.create({
        organizationId,
        userId: targetUserId,
        roleId,
        inviteStatus: 'accepted',
        invitedBy: actingUserId
        // `active` removed — OrganizationUser does not have this field
      });
      action = 'assigned';
    }

    if (action !== 'no-op') {
      // `userRepo.update({ role: legacyUserRole })` removed — User.role doesn't exist in schema
      await this._eventBus.publish(RoleEvents.roleAssignedToUser(roleId, targetUserId, organizationId, action));
      if (this._sessionAdapter?.deleteSessionsByUserId) {
        await this._sessionAdapter.deleteSessionsByUserId(targetUserId);
      }
    }

    return { roleId, roleName: role.name, userId: targetUserId, organizationId, action };
  }
}
