import { ENV } from '../../../shared/infrastructure/config/env.js';
import { logger, safeError } from '../../../shared/infrastructure/logging/logger.js';

const cacheLogger = logger.child({ module: 'dashboard-cache' });

const nonDeleted = { deletedAt: null };
const statusCodeWhere = (codes) => ({ status: { code: { in: codes } } });
const statusCodeNotWhere = (codes) => ({ status: { code: { notIn: codes } } });

const ak = (...args) => args.map((a) => (a == null ? '' : a instanceof Date ? a.getTime() : String(a))).join(':');
const safeStringify = (value) => JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? Number(v) : v));

export class DashboardRepository {
  constructor({ prisma, redisClient }) {
    this._prisma = prisma;
    this._redis = redisClient ?? null;
    this._ttl = ENV.CACHE_TTL_SECONDS;
  }

  // ── Cache internals ──────────────────────────────────────────────────────

  async _cached(organizationId, queryType, argsKey, fn) {
    if (!this._redis) return fn();
    let key;
    try {
      const version = (await this._redis.get(`dashboard:v:${organizationId}`)) ?? '0';
      key = `dashboard:${organizationId}:${version}:${queryType}:${argsKey}`;
      const hit = await this._redis.get(key);
      if (hit !== null) {
        cacheLogger.info('Dashboard cache hit', {
          operation: 'dashboard.cache',
          event: 'hit',
          queryType,
          organizationId
        });
        return JSON.parse(hit);
      }
      cacheLogger.info('Dashboard cache miss', {
        operation: 'dashboard.cache',
        event: 'miss',
        queryType,
        organizationId
      });
    } catch (err) {
      cacheLogger.warn('Dashboard cache read error, falling through to DB', {
        operation: 'dashboard.cache',
        event: 'read-error',
        queryType,
        error: safeError(err)
      });
      return fn();
    }
    const result = await fn();
    try {
      await this._redis.set(key, safeStringify(result), 'EX', this._ttl);
    } catch (err) {
      cacheLogger.warn('Dashboard cache write error', {
        operation: 'dashboard.cache',
        event: 'write-error',
        queryType,
        error: safeError(err)
      });
    }
    return result;
  }

  async _invalidateByOrganization(organizationId) {
    if (!this._redis) return;
    try {
      await this._redis.incr(`dashboard:v:${organizationId}`);
    } catch (err) {
      cacheLogger.warn('Dashboard cache invalidation error', {
        operation: 'dashboard.cache',
        event: 'invalidation-error',
        organizationId,
        error: safeError(err)
      });
    }
  }

  registerOn(eventBus) {
    const invalidate = async ({ organizationId }) => {
      if (organizationId) await this._invalidateByOrganization(organizationId);
    };
    const invalidateFromLead = async ({ lead }) => {
      if (lead?.organizationId) await this._invalidateByOrganization(lead.organizationId);
    };
    eventBus.subscribe('case.created', invalidate);
    eventBus.subscribe('case.updated', invalidate);
    eventBus.subscribe('case.statusChanged', invalidate);
    eventBus.subscribe('case.financialUpdated', invalidate);
    eventBus.subscribe('case.archived', invalidate);
    eventBus.subscribe('case.restored', invalidate);
    eventBus.subscribe('case.deleted', invalidate);
    eventBus.subscribe('lead.created', invalidate);
    eventBus.subscribe('lead.updated', invalidate);
    eventBus.subscribe('lead.deleted', invalidate);
    eventBus.subscribe('lead.statusChanged', invalidateFromLead);
    eventBus.subscribe('lead.converted', invalidateFromLead);
  }

  // ── Dashboard Stats ──────────────────────────────────────────────────────

  countActiveLeads(organizationId) {
    return this._cached(organizationId, 'countActiveLeads', '', () =>
      this._prisma.lead.count({
        where: {
          organizationId,
          ...nonDeleted,
          ...statusCodeNotWhere(['converted', 'disqualified_no_case', 'disqualified_out_of_scope'])
        }
      })
    );
  }

  countActiveCases(organizationId) {
    return this._cached(organizationId, 'countActiveCases', '', () =>
      this._prisma.case.count({
        where: {
          organizationId,
          ...nonDeleted,
          archivedAt: null,
          ...statusCodeNotWhere(['completed', 'archived', 'closed_archived'])
        }
      })
    );
  }

  countLeadsInPeriod(organizationId, start, end) {
    return this._cached(organizationId, 'countLeadsInPeriod', ak(start, end), () =>
      this._prisma.lead.count({ where: { organizationId, ...nonDeleted, createdAt: { gte: start, lte: end } } })
    );
  }

  countCasesInPeriod(organizationId, start, end) {
    return this._cached(organizationId, 'countCasesInPeriod', ak(start, end), () =>
      this._prisma.case.count({ where: { organizationId, ...nonDeleted, createdAt: { gte: start, lte: end } } })
    );
  }

  countLeadsSince(organizationId, since) {
    return this._cached(organizationId, 'countLeadsSince', ak(since), () =>
      this._prisma.lead.count({ where: { organizationId, ...nonDeleted, createdAt: { gte: since } } })
    );
  }

  countConvertedLeadsSince(organizationId, since) {
    return this._cached(organizationId, 'countConvertedLeadsSince', ak(since), () =>
      this._prisma.lead.count({
        where: { organizationId, ...nonDeleted, ...statusCodeWhere(['converted']), convertedAt: { gte: since } }
      })
    );
  }

  sumRevenueInPeriod(organizationId, start, end) {
    return this._cached(organizationId, 'sumRevenueInPeriod', ak(start, end), async () => {
      const result = await this._prisma.case.aggregate({
        _sum: { amountPaid: true },
        where: { organizationId, ...nonDeleted, settlementDate: { gte: start, lte: end } }
      });
      return Number(result._sum.amountPaid ?? 0);
    });
  }

  sumRevenueSince(organizationId, since) {
    return this._cached(organizationId, 'sumRevenueSince', ak(since), async () => {
      const result = await this._prisma.case.aggregate({
        _sum: { amountPaid: true },
        where: { organizationId, ...nonDeleted, settlementDate: { gte: since } }
      });
      return Number(result._sum.amountPaid ?? 0);
    });
  }

  // ── Activity Feed ────────────────────────────────────────────────────────

  findRecentActivities({ organizationId, limit }) {
    return this._prisma.activity.findMany({
      where: { organizationId },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
      orderBy: { occurredAt: 'desc' },
      take: limit
    });
  }

  // ── Charts: Pipeline & Status ────────────────────────────────────────────

  getLeadsPipeline({ organizationId, startDate, endDate }) {
    return this._cached(organizationId, 'getLeadsPipeline', ak(startDate, endDate), async () => {
      const rows = await this._prisma.lead.groupBy({
        by: ['statusId'],
        where: { organizationId, ...nonDeleted, createdAt: { gte: startDate, lte: endDate } },
        _count: { id: true }
      });
      const statuses = await this._prisma.leadStatus.findMany({
        where: { id: { in: rows.map((row) => row.statusId) } }
      });
      const statusById = new Map(statuses.map((status) => [status.id, status]));
      return rows.map((row) => ({
        statusId: row.statusId,
        status: statusById.get(row.statusId),
        count: row._count.id
      }));
    });
  }

  getCasesStatus({ organizationId, startDate, endDate }) {
    return this._cached(organizationId, 'getCasesStatus', ak(startDate, endDate), async () => {
      const rows = await this._prisma.case.groupBy({
        by: ['statusId'],
        where: { organizationId, ...nonDeleted, createdAt: { gte: startDate, lte: endDate } },
        _count: { id: true }
      });
      const statuses = await this._prisma.caseStatus.findMany({
        where: { id: { in: rows.map((row) => row.statusId) } }
      });
      const statusById = new Map(statuses.map((status) => [status.id, status]));
      return rows.map((row) => ({
        statusId: row.statusId,
        status: statusById.get(row.statusId),
        count: row._count.id
      }));
    });
  }

  // ── Charts: Revenue Trends ───────────────────────────────────────────────

  sumRevenueForMonth(organizationId, monthStart, monthEnd) {
    return this._cached(organizationId, 'sumRevenueForMonth', ak(monthStart, monthEnd), async () => {
      const result = await this._prisma.case.aggregate({
        _sum: { amountPaid: true },
        where: { organizationId, ...nonDeleted, settlementDate: { gte: monthStart, lte: monthEnd } }
      });
      return Number(result._sum.amountPaid ?? 0);
    });
  }

  // ── Charts: Referral Sources ─────────────────────────────────────────────

  getReferralSourcesPerformance({ organizationId, startDate, endDate }) {
    return this._cached(
      organizationId,
      'getReferralSourcesPerformance',
      ak(startDate, endDate),
      () =>
        this._prisma.$queryRaw`
        SELECT rs.id,
          rs.organization_id AS "organizationId",
          rs.code,
          rs.name,
          rs.triggers_field AS "triggersField",
          rs.display_order AS "displayOrder",
          rs.is_system AS "isSystem",
          rs.active,
          rs.created_at AS "createdAt",
          COUNT(l.id)::int AS "leadsCount"
        FROM referral_sources rs
        LEFT JOIN leads l ON l.source_id = rs.id
          AND l.deleted_at IS NULL
          AND l.created_at >= ${startDate}
          AND l.created_at <= ${endDate}
        WHERE rs.organization_id = ${organizationId}
          AND rs.active = true
        GROUP BY rs.id
        ORDER BY "leadsCount" DESC
        LIMIT 10
      `
    );
  }

  // ── Charts: Team Performance ─────────────────────────────────────────────

  getTeamPerformance({ organizationId, startDate, endDate, limit = 100 }) {
    return this._cached(organizationId, 'getTeamPerformance', ak(startDate, endDate, limit), () =>
      this._prisma.organizationUser.findMany({
        where: { organizationId, inviteStatus: 'accepted', revokedAt: null, user: { deletedAt: null } },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              status: true,
              createdLeads: {
                where: { organizationId, ...nonDeleted, createdAt: { gte: startDate, lte: endDate } },
                select: { id: true }
              },
              assignedCases: {
                where: { organizationId, ...nonDeleted, createdAt: { gte: startDate, lte: endDate } },
                select: { id: true }
              }
            }
          },
          role: true
        },
        take: limit
      })
    );
  }

  // ── Upcoming Tasks ───────────────────────────────────────────────────────

  async findUpcomingTasks({ organizationId, userId, limit }) {
    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return this._prisma.task.findMany({
      where: {
        organizationId,
        assignedToId: userId,
        status: { notIn: ['completed', 'cancelled'] },
        dueDate: { gte: now, lte: sevenDaysFromNow }
      },
      include: { case: true, patient: true, lead: true },
      orderBy: { dueDate: 'asc' },
      take: limit
    });
  }

  // ── Notifications ────────────────────────────────────────────────────────

  async findNotifications({ organizationId, userId, limit, unreadOnly }) {
    const where = { organizationId, userId, dismissedAt: null };
    if (unreadOnly) where.readAt = null;
    return this._prisma.notificationDelivery.findMany({
      where,
      include: { notification: true },
      orderBy: { createdAt: 'desc' },
      take: limit
    });
  }

  async findNotification({ notificationId, organizationId, userId }) {
    return this._prisma.notificationDelivery.findFirst({
      where: { notificationId: BigInt(notificationId), organizationId, userId, dismissedAt: null },
      include: { notification: true }
    });
  }

  async markNotificationRead({ notificationId, organizationId, userId }) {
    return this._prisma.notificationDelivery.updateMany({
      where: { notificationId: BigInt(notificationId), organizationId, userId, dismissedAt: null },
      data: { readAt: new Date() }
    });
  }

  // ── Conversion Funnel ────────────────────────────────────────────────────

  countLeadsInRange(organizationId, startDate, endDate) {
    return this._cached(organizationId, 'countLeadsInRange', ak(startDate, endDate), () =>
      this._prisma.lead.count({ where: { organizationId, ...nonDeleted, createdAt: { gte: startDate, lte: endDate } } })
    );
  }

  countQualifiedLeadsInRange(organizationId, startDate, endDate) {
    return this._cached(organizationId, 'countQualifiedLeadsInRange', ak(startDate, endDate), () =>
      this._prisma.lead.count({
        where: {
          organizationId,
          ...nonDeleted,
          ...statusCodeWhere(['qualified_ready_convert', 'converted']),
          createdAt: { gte: startDate, lte: endDate }
        }
      })
    );
  }

  countConvertedLeadsInRange(organizationId, startDate, endDate) {
    return this._cached(organizationId, 'countConvertedLeadsInRange', ak(startDate, endDate), () =>
      this._prisma.lead.count({
        where: {
          organizationId,
          ...nonDeleted,
          ...statusCodeWhere(['converted']),
          convertedAt: { gte: startDate, lte: endDate }
        }
      })
    );
  }

  countClosedCasesInRange(organizationId, startDate, endDate) {
    return this._cached(organizationId, 'countClosedCasesInRange', ak(startDate, endDate), () =>
      this._prisma.case.count({
        where: {
          organizationId,
          ...nonDeleted,
          ...statusCodeWhere(['completed']),
          createdAt: { gte: startDate, lte: endDate }
        }
      })
    );
  }

  // ── Analytics: Lead Sources ──────────────────────────────────────────────

  getLeadSourceAnalytics({ organizationId, startDate, endDate }) {
    return this._cached(
      organizationId,
      'getLeadSourceAnalytics',
      ak(startDate, endDate),
      () =>
        this._prisma.$queryRaw`
        SELECT rs.id,
          rs.organization_id AS "organizationId",
          rs.code,
          rs.name,
          COUNT(l.id)::int AS count,
          COUNT(CASE WHEN ls.code = 'converted' THEN 1 END)::int AS converted
        FROM referral_sources rs
        LEFT JOIN leads l ON l.source_id = rs.id
          AND l.deleted_at IS NULL
          AND l.created_at >= ${startDate}
          AND l.created_at <= ${endDate}
        LEFT JOIN lead_statuses ls ON ls.id = l.status_id
        WHERE rs.organization_id = ${organizationId}
          AND rs.active = true
        GROUP BY rs.id
        ORDER BY count DESC
      `
    );
  }

  // ── Analytics: Case Outcomes ─────────────────────────────────────────────

  getCaseOutcomeAnalytics({ organizationId, startDate, endDate }) {
    return this._cached(
      organizationId,
      'getCaseOutcomeAnalytics',
      ak(startDate, endDate),
      () =>
        this._prisma.$queryRaw`
        SELECT cs.id AS "statusId",
          cs.code,
          cs.name,
          COUNT(c.id)::int AS count,
          AVG(c.amount_paid) AS "avgAmountPaid",
          SUM(c.amount_paid) AS "totalAmountPaid"
        FROM case_statuses cs
        LEFT JOIN cases c ON c.status_id = cs.id
          AND c.deleted_at IS NULL
          AND c.organization_id = ${organizationId}
          AND c.created_at >= ${startDate}
          AND c.created_at <= ${endDate}
        WHERE cs.active = true
        GROUP BY cs.id
        ORDER BY count DESC
      `
    );
  }
}
