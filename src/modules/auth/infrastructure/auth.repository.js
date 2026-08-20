import { UserEntity } from '../domain/user.entity.js';
import { getPrismaClient } from './auth-repository.helpers.js';

const USER_SELECT = {
  id: true,
  cognitoUserId: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  title: true,
  avatarS3Key: true,
  timezone: true,
  locale: true,
  status: true,
  mfaEnrolled: true,
  mfaSecret: true,
  mfaEnrolledAt: true,
  mfaMethod: true,
  lastSeenAt: true,
  createdAt: true,
  updatedAt: true
};

export class AuthRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  #toEntity(record) {
    if (!record) return null;
    return new UserEntity(record);
  }

  async existsByEmail(email) {
    const count = await this._prisma.user.count({
      where: { email: email.toLowerCase().trim() }
    });
    return count > 0;
  }

  async findByEmail(email) {
    const record = await this._prisma.user.findFirst({
      where: { email: email.toLowerCase().trim() },
      select: USER_SELECT
    });
    return this.#toEntity(record);
  }

  async findActiveByEmail(email) {
    const record = await this._prisma.user.findFirst({
      where: { email: email.toLowerCase().trim(), status: 'active' },
      select: USER_SELECT
    });
    return this.#toEntity(record);
  }

  async findById(id) {
    const record = await this._prisma.user.findFirst({
      where: { id },
      select: USER_SELECT
    });
    return this.#toEntity(record);
  }

  async findMfaSecret(userId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.user.findFirst({
      where: { id: userId },
      select: { mfaSecret: true, mfaEnrolled: true }
    });
  }

  async findPrimaryOrgContext(userId) {
    const orgUser = await this._prisma.organizationUser.findFirst({
      where: {
        userId,
        inviteStatus: 'accepted'
      },
      orderBy: { id: 'asc' },
      include: {
        organization: {
          select: {
            id: true,
            companyName: true,
            businessType: true,
            timezone: true,
            active: true,
            mfaRequired: true,
            mfaGracePeriodDays: true,
            mfaRequiredSince: true
          }
        },
        role: {
          include: {
            rolePermissions: {
              include: { permission: true }
            }
          }
        }
      }
    });

    if (!orgUser) {
      return {
        organizationId: null,
        roleId: null,
        roleKey: null,
        roleLabel: null,
        organizationData: null,
        permissions: [],
        mfaRequired: true,
        mfaGracePeriodDays: 10,
        mfaRequiredSince: null
      };
    }

    const { organizationId, roleId } = orgUser;
    const org = orgUser.organization;
    const role = orgUser.role;

    const organizationData = org?.active
      ? { id: org.id, companyName: org.companyName, businessType: org.businessType, timezone: org.timezone }
      : null;

    const roleKey = role?.name ?? null;
    const roleLabel = roleKey;

    const permissions = role?.rolePermissions ? role.rolePermissions.map((rp) => rp.permission.key) : [];

    return {
      organizationId,
      roleId,
      roleKey,
      roleLabel,
      organizationData,
      permissions,
      mfaRequired: org?.mfaRequired ?? true,
      mfaGracePeriodDays: org?.mfaGracePeriodDays ?? 10,
      mfaRequiredSince: org?.mfaRequiredSince ?? null
    };
  }

  async findActiveOrganizationContextById(organizationId) {
    const org = await this._prisma.organization.findFirst({
      where: { id: organizationId, active: true },
      select: { id: true, companyName: true, businessType: true, timezone: true }
    });
    return org ?? null;
  }

  async enrollMfa(userId, { encryptedSecret, method = 'totp' }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.user.update({
      where: { id: userId },
      data: {
        mfaEnrolled: true,
        mfaSecret: encryptedSecret,
        mfaEnrolledAt: new Date(),
        mfaMethod: method
      }
    });
  }

  async create(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);

    const record = await prisma.user.create({
      data: {
        cognitoUserId: data.cognitoUserId ?? null,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone ?? null,
        status: 'pending'
      }
    });

    return this.#toEntity(record);
  }

  async deleteUser(where, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.user.deleteMany({ where });
  }

  async updateUser(where, data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.user.updateMany({ where, data });
  }

  async updateOrgUser(where, data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.organizationUser.updateMany({ where, data });
  }

  async markVerified(userId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    await prisma.user.update({ where: { id: userId }, data: { status: 'active' } });
  }

  async updateLastLogin(userId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    await prisma.user.update({ where: { id: userId }, data: { lastSeenAt: new Date() } });
  }
}
