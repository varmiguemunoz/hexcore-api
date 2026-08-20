import { OrganizationEntity } from '../domain/organization.entity.js';
import { unwrapPrismaClient } from '../../../shared/infrastructure/database/prisma/prisma-transaction-context.js';

const getPrismaClient = (prisma, transaction) => unwrapPrismaClient(transaction) ?? prisma;

export class OrganizationRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  #toEntity(record) {
    if (!record) return null;
    return new OrganizationEntity(record);
  }

  async create(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const record = await prisma.organization.create({
      data: {
        companyName: data.name,
        email: data.email ?? '',
        phone: data.phone ?? null,
        address: data.address ?? null,
        state: data.state ?? null,
        zipCode: data.zipCode ?? null,
        ownerId: data.ownerId
      }
    });
    return this.#toEntity(record);
  }

  // ── OrgUser ──────────────────────────────────────────────────────────

  async createOrgUser(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organizationUser.create({
      data: {
        organizationId: data.organizationId,
        userId: data.userId,
        roleId: data.roleId,
        inviteStatus: data.inviteStatus,
        invitedBy: data.invitedBy ?? null
      }
    });
  }

  // ── Role ─────────────────────────────────────────────────────────────

  async createRole(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    // Strip fields that don't exist in the Role schema
    const { isPortalAdmin: _ip, active: _a, ...roleData } = data;
    return prisma.role.create({ data: roleData });
  }

  // ── Permissions ───────────────────────────────────────────────────────

  async findAllPermissions(query = {}, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.permission.findMany({ where: query.where ?? {} });
  }

  async bulkCreateRolePermissions(records, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.rolePermission.createMany({ data: records, skipDuplicates: true });
  }

  // ── Organization ──────────────────────────────────────────────────────

  async findOne({ where } = {}) {
    const record = await this._prisma.organization.findFirst({ where });
    return this.#toEntity(record);
  }

  async findById(id) {
    const record = await this._prisma.organization.findFirst({
      where: { id },
      select: {
        id: true,
        companyName: true,
        legalName: true,
        email: true,
        supportEmail: true,
        phone: true,
        address: true,
        state: true,
        zipCode: true,
        ownerId: true,
        businessType: true,
        timezone: true,
        currency: true,
        active: true,
        createdAt: true,
        updatedAt: true
      }
    });
    return this.#toEntity(record);
  }

  async update(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const { where } = options;
    const updateData = { ...data };
    if (updateData.name !== undefined) {
      updateData.companyName = updateData.name;
      delete updateData.name;
    }
    delete updateData.description;
    return prisma.organization.updateMany({ where, data: updateData });
  }

  async deleteOrganization(where, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organization.deleteMany({ where });
  }

  async deleteOrganizationUsers(where, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organizationUser.deleteMany({ where });
  }
}
