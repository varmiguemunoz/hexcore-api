import { unwrapPrismaClient } from '../../../shared/infrastructure/database/prisma/prisma-transaction-context.js';
import { mapLegacyRoleToCanonical, normalizeRoleKey } from '../../../shared/constants/rbac.roles.js';

const getPrismaClient = (prisma, transaction) => unwrapPrismaClient(transaction) ?? prisma;

export class SettingsRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findOrganization(options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organization.findFirst({ where: options.where });
  }

  async updateOrganization(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organization.updateMany({ where: options.where, data });
  }

  async findUserById(id, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.user.findFirst({ where: { id } });
  }

  async findUserByEmail(email, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.user.findFirst({ where: { email } });
  }

  async createUser(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.user.create({ data });
  }

  async updateUser(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.user.updateMany({ where: options.where, data });
  }

  async findOrgUser(options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organizationUser.findFirst({ where: options.where });
  }

  async findOrgUserWithUser({ userId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organizationUser.findFirst({
      where: {
        userId,
        organizationId
      },
      include: {
        user: true,
        role: {
          select: {
            id: true,
            name: true,
            description: true
          }
        }
      }
    });
  }

  async findOrgUserWithRole({ userId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organizationUser.findFirst({
      where: {
        userId,
        organizationId
      },
      include: {
        role: {
          select: {
            id: true,
            name: true,
            description: true
          }
        }
      }
    });
  }

  async findOrganizationUsers({ organizationId, page, limit, search, role, roleKey, status, sortBy, sortOrder }) {
    const prisma = this._prisma;
    const requestedRoleKey = normalizeRoleKey(roleKey) || mapLegacyRoleToCanonical(role, null);

    const roleFilter = requestedRoleKey && requestedRoleKey !== 'all' ? { name: requestedRoleKey } : {};

    const userWhere = {};
    if (search) {
      userWhere.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }
    if (status && status !== 'all') userWhere.status = status;

    const where = {
      organizationId,
      revokedAt: null,
      user: Object.keys(userWhere).length > 0 ? userWhere : undefined,
      role: Object.keys(roleFilter).length > 0 ? roleFilter : undefined
    };

    const SAFE_SORT_FIELDS = ['firstName', 'lastName', 'email', 'status', 'createdAt', 'updatedAt', 'lastSeenAt'];
    const safeSortBy = SAFE_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
    const safeSortOrder = String(sortOrder || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';

    const [count, rows] = await Promise.all([
      prisma.organizationUser.count({ where }),
      prisma.organizationUser.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              status: true,
              phone: true,
              avatarS3Key: true,
              lastSeenAt: true,
              timezone: true,
              createdAt: true,
              updatedAt: true
            }
          },
          role: { select: { id: true, name: true, description: true } }
        },
        orderBy: { user: { [safeSortBy]: safeSortOrder } },
        skip: (page - 1) * limit,
        take: limit
      })
    ]);

    return { count, rows };
  }

  async createOrgUser(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organizationUser.create({ data });
  }

  async updateOrgUser(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organizationUser.updateMany({ where: options.where, data });
  }

  async deleteOrgUser(options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organizationUser.deleteMany({ where: options.where });
  }

  async deleteUser(options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.user.deleteMany({ where: options.where });
  }

  async findRole(options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const { active: _active, ...safeWhere } = options.where ?? {};
    return prisma.role.findFirst({ where: safeWhere });
  }

  async findRoles(options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const { active: _active, ...safeWhere } = options.where ?? {};
    return prisma.role.findMany({ where: safeWhere, orderBy: { id: 'asc' } });
  }

  async createActivity(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.activity.create({ data });
  }
}
