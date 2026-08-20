import { getPrismaClient, normalizeRecord, normalizeRecords } from './case-repository.helpers.js';

const withInsensitiveEquals = (value) => ({
  equals: String(value).trim(),
  mode: 'insensitive'
});

export class CaseActivityRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findActivities({ organizationId, entityType, entityId, limit }) {
    const activities = normalizeRecords(
      await this._prisma.activity.findMany({
        where: {
          organizationId,
          entityType,
          entityId
        },
        orderBy: { createdAt: 'desc' },
        ...(limit ? { take: limit } : {})
      })
    );

    const userIds = [...new Set(activities.map((activity) => activity.userId).filter(Boolean))];
    const users = normalizeRecords(
      await this._prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, firstName: true, lastName: true }
      })
    );
    const userById = new Map(users.map((user) => [user.id, user]));

    return activities.map((activity) => ({
      ...activity,
      user: userById.get(activity.userId) ?? null
    }));
  }

  async createActivity(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(await prisma.activity.create({ data }));
  }

  async findOrganizationUserByID({ userId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.organizationUser.findFirst({
        where: {
          userId,
          organizationId
        }
      })
    );
  }

  async findActiveReferralContactById({ contactId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.contact.findFirst({
        where: { id: contactId, organizationId, active: true }
      })
    );
  }

  async findActivePartnerContactByPartnerId({ partnerId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.contact.findFirst({
        where: {
          sourceId: partnerId,
          organizationId,
          type: 'partner',
          active: true
        },
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }]
      })
    );
  }

  async findActiveClinicById({ clinicId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.clinic.findFirst({
        where: {
          id: clinicId,
          organizationId
        }
      })
    );
  }

  async findActivePartnerByEmail({ organizationId, email }, options = {}) {
    if (!email) return null;

    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.partner.findFirst({
        where: {
          organizationId,
          generalEmail: withInsensitiveEquals(email)
        }
      })
    );
  }

  async findActiveUserByEmail({ email }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.user.findFirst({
        where: {
          email: withInsensitiveEquals(email),
          status: 'active'
        }
      })
    );
  }

  async findActiveUserById({ id }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.user.findFirst({
        where: {
          id,
          status: 'active'
        }
      })
    );
  }

  async findReferralSourceByName({ organizationId, name }, options = {}) {
    if (!name) return null;
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.referralSource.findFirst({
        where: {
          organizationId,
          name: withInsensitiveEquals(name),
          active: true
        },
        select: { id: true, name: true, code: true }
      })
    );
  }

  async createContact(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(await prisma.contact.create({ data }));
  }
}
