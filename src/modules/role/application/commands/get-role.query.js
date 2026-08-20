import { RoleNotFoundError } from '../../domain/role.errors.js';

export class GetRoleQuery {
  constructor({ roleRepo, orgUserRepo }) {
    this._roleRepo = roleRepo;
    this._orgUserRepo = orgUserRepo;
  }

  async execute({ roleId, organizationId }) {
    const role = await this._roleRepo.findOne({
      where: { id: roleId, organizationId }
    });

    if (!role) throw new RoleNotFoundError();

    // `active: true` removed from count — OrgUser doesn't have active
    const memberCount = await this._orgUserRepo.count({
      where: { roleId, organizationId, inviteStatus: 'accepted' }
    });

    // `role.toJSON()` removed — Prisma returns plain objects, no toJSON needed
    return { ...role, assignedUsers: memberCount };
  }
}
