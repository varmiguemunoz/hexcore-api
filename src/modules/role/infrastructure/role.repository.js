import { unwrapPrismaClient } from '../../../shared/infrastructure/database/prisma/prisma-transaction-context.js';

const getPrismaClient = (prisma, transaction) => unwrapPrismaClient(transaction) ?? prisma;

/**
 * Strips `active` from a where clause — Role does not have `active` field.
 * Role soft delete is via `deletedAt`. Pass `active: true` → becomes `deletedAt: null`.
 */
const stripActive = (where = {}) => {
  const { active, ...rest } = where;
  if (active === true || active === undefined) {
    // treat `active: true` as "not deleted"
    if (!rest.deletedAt) rest.deletedAt = null;
  }
  return rest;
};

export class RoleRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findOne(options) {
    const where = options?.where ? stripActive(options.where) : {};
    return this._prisma.role.findFirst({ where });
  }

  async findAll(options = {}) {
    const where = options?.where ? stripActive(options.where) : {};
    return this._prisma.role.findMany({ where });
  }

  async findOneExcluding({ where, excludeId }) {
    const cleanWhere = stripActive(where);
    return this._prisma.role.findFirst({
      where: { ...cleanWhere, id: { not: excludeId } }
    });
  }

  async createRole(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.role.create({
      data: {
        organizationId: data.organizationId,
        name: data.name || 'Admin',
        description: data.description || 'Default admin role',
        isDefault: data.isDefault ?? false,
        createdBy: data.createdBy
        // `isPortalAdmin`, `active` removed — not in Role schema
      }
    });
  }

  async rolePermissionBulkCreate(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.rolePermission.createMany({
      data: data.map((item) => ({
        roleId: item.roleId,
        permissionId: item.permissionId,
        grantedBy: item.grantedBy ?? item.createdBy ?? null
      }))
    });
  }

  async deleteRole(where, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.role.deleteMany({ where });
  }

  async deleteRolePermissions(where, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.rolePermission.deleteMany({ where });
  }

  async create(data) {
    // Strip `active` if passed — not in Role schema
    const { active: _active, ...safeData } = data;
    return this._prisma.role.create({ data: safeData });
  }

  async update(data, options = {}) {
    const { where, ...rest } = options;
    const prisma = getPrismaClient(this._prisma, rest.transaction);
    // `active: false` → `deletedAt: new Date()` for soft delete
    // `isPortalAdmin` removed — not in Role schema
    const { active, isPortalAdmin: _ip, ...safeData } = data;
    if (active === false) safeData.deletedAt = new Date();
    return prisma.role.updateMany({ where, data: safeData });
  }
}

export class OrgUserRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findOne(options) {
    // `active` removed — OrganizationUser does not have this field
    const { active, ...where } = options?.where ?? options ?? {};
    void active;
    return this._prisma.organizationUser.findFirst({ where });
  }

  async create(data) {
    // `active` removed — OrganizationUser does not have this field
    const { active: _active, ...safeData } = data;
    return this._prisma.organizationUser.create({ data: safeData });
  }

  async update(data, options = {}) {
    const { where, ...rest } = options;
    const prisma = getPrismaClient(this._prisma, rest.transaction);
    return prisma.organizationUser.updateMany({ where, data });
  }

  async count(options = {}) {
    // `active` removed — OrganizationUser does not have this field
    const { active, ...where } = options?.where ?? {};
    void active;
    return this._prisma.organizationUser.count({ where });
  }

  async countByRoleIds({ roleIds, organizationId, inviteStatus }) {
    // `active` removed — already handled in migration
    const results = await this._prisma.organizationUser.groupBy({
      by: ['roleId'],
      where: { roleId: { in: roleIds }, organizationId, inviteStatus },
      _count: { id: true }
    });
    return results.map((r) => ({ roleId: r.roleId, memberCount: r._count.id }));
  }
}

export class UserRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findOne(options) {
    // `active` removed — User uses `status` enum
    const { active, ...where } = options?.where ?? {};
    if (active === true) where.status = 'active';
    return this._prisma.user.findFirst({ where });
  }

  async update(data, options = {}) {
    const { where, ...rest } = options;
    const prisma = getPrismaClient(this._prisma, rest.transaction);
    // `role` removed — not in User schema; User.role doesn't exist
    const { role: _role, ...safeData } = data;
    return prisma.user.updateMany({ where, data: safeData });
  }
}
