import { unwrapPrismaClient } from '../../../shared/infrastructure/database/prisma/prisma-transaction-context.js';

const getPrismaClient = (prisma, transaction) => unwrapPrismaClient(transaction) ?? prisma;

export class PermissionRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  // ── Permission ───────────────────────────────────────────────────────────

  async findAllPermissions(options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    // `active` removed — Permission does not have this field in schema
    const { active: _active, ...where } = options.where ?? {};
    return prisma.permission.findMany({
      where: Object.keys(where).length ? where : undefined,
      orderBy: options.order
    });
  }

  async findPermissionsByIds(ids) {
    // `active` parameter removed — Permission does not have this field
    return this._prisma.permission.findMany({ where: { id: { in: ids } } });
  }

  async findPermissionsByIdsAndModule(ids, module) {
    // `active` parameter removed — Permission does not have this field
    return this._prisma.permission.findMany({
      where: { id: { in: ids }, module },
      select: { id: true, name: true, key: true, description: true, module: true }
    });
  }

  // ── Role ─────────────────────────────────────────────────────────────────

  async findRole(options) {
    const { active: _active, ...where } = options?.where ?? options ?? {};
    return this._prisma.role.findFirst({ where });
  }

  // ── RolePermission ───────────────────────────────────────────────────────

  async findAllRolePermissions(options = {}) {
    // `active` removed — RolePermission does not have this field
    // `attributes` removed — Sequelize syntax, not used in Prisma
    const { active: _active, attributes: _attr, ...where } = options?.where ?? {};
    return this._prisma.rolePermission.findMany({ where });
  }

  async destroyRolePermissions(where, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.rolePermission.deleteMany({ where });
  }

  async destroyRolePermissionsByPermissionIds({ roleId, permissionIds }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.rolePermission.deleteMany({
      where: { roleId, permissionId: { in: permissionIds } }
    });
  }

  async bulkCreateRolePermissions(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.rolePermission.createMany({
      data: data.map((item) => ({
        roleId: item.roleId,
        permissionId: item.permissionId,
        grantedBy: item.grantedBy ?? item.createdBy ?? null
        // `active` removed — RolePermission does not have this field
      }))
    });
  }

  // ── OrganizationUser ─────────────────────────────────────────────────────

  async findOrgUser(options) {
    // `active` removed — OrganizationUser does not have this field
    const { active: _active, ...where } = options?.where ?? options ?? {};
    return this._prisma.organizationUser.findFirst({ where });
  }

  async findOrgUsersByRoleId({ organizationId, roleId, inviteStatus = 'accepted' }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organizationUser.findMany({
      where: { organizationId, roleId, inviteStatus },
      select: { userId: true }
    });
  }
}
