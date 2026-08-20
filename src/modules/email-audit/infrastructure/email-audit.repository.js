import { getPrismaClient } from './email-audit-repository.helpers.js';

export class EmailAuditRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async create(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);

    return prisma.emailAudit.create({
      data: {
        organizationId: data.organizationId,
        triggeredByUserId: data.triggeredByUserId ?? null,
        emailClass: data.emailClass,
        sourceType: data.sourceType,
        sourceId: data.sourceId ?? null,
        recipients: data.recipients,
        fromAddress: data.fromAddress,
        replyTo: data.replyTo ?? null,
        subject: data.subject ?? null,
        sourceTrackingId: data.sourceTrackingId ?? null,
        status: data.status,
        failureReason: data.failureReason ?? null
      }
    });
  }

  async findByTrackingId(sourceTrackingId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.emailAudit.findUnique({ where: { sourceTrackingId } });
  }

  async updateStatus(id, status, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.emailAudit.update({
      where: { id },
      data: { status }
    });
  }

  async recordOpened(id, openedAt, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.emailAudit.update({
      where: { id },
      data: { openedAt }
    });
  }

  async findAuditsNeedingReconciliation(options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const now = Date.now();
    const minAgeMs = options.minAgeMs ?? 2 * 60 * 1000;
    const maxAgeMs = options.maxAgeMs ?? 7 * 24 * 60 * 60 * 1000;
    const limit = options.limit ?? 200;

    return prisma.emailAudit.findMany({
      where: {
        status: { in: ['sent', 'temporary_failure'] },
        sourceTrackingId: { not: null },
        createdAt: {
          lte: new Date(now - minAgeMs),
          gte: new Date(now - maxAgeMs)
        }
      },
      take: limit,
      orderBy: { createdAt: 'asc' }
    });
  }
}
