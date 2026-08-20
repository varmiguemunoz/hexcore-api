import { UserEntity } from '../domain/user.entity.js';
import { normalizeRoleKey } from '../../../shared/constants/rbac.roles.js';
import { unwrapPrismaClient } from '../../../shared/infrastructure/database/prisma/prisma-transaction-context.js';

const getPrismaClient = (prisma, transaction) => unwrapPrismaClient(transaction) ?? prisma;

export class UserRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  #toEntity(record) {
    if (!record) return null;
    return new UserEntity(record);
  }

  async findActiveByEmail(email) {
    const record = await this._prisma.user.findFirst({
      where: {
        email: email.toLowerCase().trim(),
        status: 'active'
      }
    });
    return this.#toEntity(record);
  }

  async findById(id) {
    const record = await this._prisma.user.findFirst({ where: { id } });
    return this.#toEntity(record);
  }

  async updateProfileImg(userId, s3Key) {
    await this._prisma.user.updateMany({
      where: { id: userId },
      data: { avatarS3Key: s3Key }
    });
  }

  async markVerified(userId, transaction = null) {
    const prisma = getPrismaClient(this._prisma, transaction);
    await prisma.user.updateMany({
      where: { id: userId },
      data: { status: 'active' }
    });
  }

  async updateLastLogin(userId, transaction = null) {
    const prisma = getPrismaClient(this._prisma, transaction);
    await prisma.user.updateMany({
      where: { id: userId },
      data: { lastSeenAt: new Date() }
    });
  }

  async findPrimaryOrgContext(userId) {
    const orgUser = await this._prisma.organizationUser.findFirst({
      where: {
        userId,
        inviteStatus: 'accepted'
      },
      orderBy: { id: 'asc' }
    });
    if (!orgUser) return { organizationId: null, roleId: null, organizationData: null, permissions: [] };
    return this.findOrgContext(userId, orgUser.organizationId);
  }

  async findOrgContext(userId, organizationId) {
    const orgUser = await this._prisma.organizationUser.findFirst({
      where: {
        userId,
        organizationId,
        inviteStatus: 'accepted'
      }
    });

    if (!orgUser) {
      return {
        organizationId: null,
        roleId: null,
        roleKey: null,
        roleLabel: null,
        organizationData: null,
        permissions: []
      };
    }

    const roleId = orgUser.roleId;

    const org = await this._prisma.organization.findFirst({
      where: { id: organizationId, active: true },
      select: { id: true, companyName: true, businessType: true, timezone: true }
    });

    let permissions = [];
    let roleKey = null;
    let roleLabel = null;

    if (roleId) {
      const role = await this._prisma.role.findFirst({
        where: { id: roleId },
        select: { name: true }
      });
      roleKey = normalizeRoleKey(role?.name);
      roleLabel = roleKey;

      const rolePermissions = await this._prisma.rolePermission.findMany({
        where: { roleId },
        select: { permissionId: true }
      });

      const permissionIds = rolePermissions.map((rp) => rp.permissionId);
      if (permissionIds.length) {
        const permissionRecords = await this._prisma.permission.findMany({
          where: { id: { in: permissionIds } },
          select: { key: true }
        });
        permissions = permissionRecords.map((p) => p.key);
      }
    }

    return {
      organizationId,
      roleId,
      roleKey,
      roleLabel,
      organizationData: org ?? null,
      permissions
    };
  }
}
