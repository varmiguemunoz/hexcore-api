export class GetAllRolesQuery {
  constructor({ roleRepo, orgUserRepo }) {
    this._roleRepo = roleRepo;
    this._orgUserRepo = orgUserRepo;
  }

  async execute({ organizationId }) {
    // `active: true` removed from where — Role uses `deletedAt`; repository handles translation
    const roles = await this._roleRepo.findAll({
      where: { organizationId }
    });

    if (roles.length === 0) return [];

    const roleIds = roles.map((role) => role.id);

    // `active` removed from countByRoleIds — OrgUser doesn't have active
    const counts = await this._orgUserRepo.countByRoleIds({
      roleIds,
      organizationId,
      inviteStatus: 'accepted'
    });

    const countMap = counts.reduce((acc, item) => {
      acc[item.roleId] = Number(item.memberCount) || 0;
      return acc;
    }, {});

    return roles.map((role) => ({
      ...role,
      assignedUsers: countMap[role.id] || 0
    }));
  }
}
