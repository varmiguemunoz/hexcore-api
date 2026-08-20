import { getRoleLabelByKey, normalizeRoleKey } from '../../../../shared/constants/rbac.roles.js';

export class GetUsersQuery {
  constructor({ settingsRepo }) {
    this._settingsRepo = settingsRepo;
  }

  async execute({ organizationId, page, limit, search, role, roleKey, status, sortBy, sortOrder }) {
    const { count, rows } = await this._settingsRepo.findOrganizationUsers({
      organizationId,
      page,
      limit,
      search,
      role,
      roleKey,
      status,
      sortBy,
      sortOrder
    });

    const users = rows.map((orgUser) => {
      const normalizedRoleKey = normalizeRoleKey(orgUser.role?.name);
      const roleLabel = getRoleLabelByKey(normalizedRoleKey);

      return {
        roleKey: normalizedRoleKey,
        roleLabel,
        role: roleLabel,
        id: orgUser.user.id,
        firstName: orgUser.user.firstName,
        lastName: orgUser.user.lastName,
        fullName: `${orgUser.user.firstName} ${orgUser.user.lastName}`,
        email: orgUser.user.email,
        roleId: orgUser.roleId,
        status: orgUser.user.status,
        inviteStatus: orgUser.inviteStatus,
        phone: orgUser.user.phone,
        department: null,
        avatarS3Key: orgUser.user.avatarS3Key ?? null,
        logo: orgUser.user.avatarS3Key ?? null,
        lastSeenAt: orgUser.user.lastSeenAt ?? null,
        joinedAt: orgUser.createdAt,
        createdAt: orgUser.user.createdAt,
        updatedAt: orgUser.user.updatedAt
      };
    });

    return {
      users,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit
      }
    };
  }
}
