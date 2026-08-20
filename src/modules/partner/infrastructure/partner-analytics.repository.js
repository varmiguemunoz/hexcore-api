import pkg from '@prisma/client';
import { getMatchingPartnerTypes } from '../domain/partner-type-search.js';

const { Prisma } = pkg;

const PARTNER_LIST_INCLUDE = {
  partnerContacts: {
    where: { deletedAt: null },
    include: { role: true },
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }]
  },
  practiceAreas: {
    include: { practiceArea: true },
    orderBy: { createdAt: 'asc' }
  }
};

export class PartnerAnalyticsRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findPartnersWithLeadMetrics({
    organizationId,
    page = 1,
    limit = 10,
    search,
    status,
    sortBy = 'createdAt',
    sortOrder = 'DESC'
  }) {
    const orgId = parseInt(organizationId, 10);
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const offset = (pageNum - 1) * limitNum;

    const where = { organizationId: orgId };
    if (status && status !== 'all') where.relationshipStatus = status;
    if (search) {
      const partnerTypeMatches = getMatchingPartnerTypes(search);
      where.OR = [
        { organizationName: { contains: search, mode: 'insensitive' } },
        { mainPhone: { contains: search, mode: 'insensitive' } },
        { generalEmail: { contains: search, mode: 'insensitive' } }
      ];
      if (partnerTypeMatches.length > 0) {
        where.OR.push({ partnerType: { in: partnerTypeMatches } });
      }
    }

    const orderField = sortBy === 'updatedAt' ? 'updatedAt' : 'createdAt';
    const direction = String(sortOrder).toLowerCase() === 'asc' ? 'asc' : 'desc';

    const [count, partners] = await Promise.all([
      this._prisma.partner.count({ where }),
      this._prisma.partner.findMany({
        where,
        include: PARTNER_LIST_INCLUDE,
        orderBy: { [orderField]: direction },
        take: limitNum,
        skip: offset
      })
    ]);

    if (partners.length === 0) {
      return { count, rows: [] };
    }

    const partnerIds = partners.map((p) => p.id);
    const metricsRows = await this._prisma.$queryRaw`
      SELECT p.id,
        (SELECT COUNT(*)::int FROM leads l
         WHERE l.referral_partner_id = p.id
           AND l.deleted_at IS NULL) AS "inboundLeadsCount",
        (SELECT COUNT(*)::int FROM cases c
         WHERE c.referred_out_partner_id = p.id
           AND c.deleted_at IS NULL) AS "outboundLeadsCount"
      FROM partners p
      WHERE p.id IN (${Prisma.join(partnerIds)})
    `;

    const metricsById = new Map(metricsRows.map((row) => [row.id, row]));

    const rows = partners.map((partner) => {
      const metrics = metricsById.get(partner.id);
      return {
        ...partner,
        inboundLeadsCount: Number(metrics?.inboundLeadsCount ?? 0),
        outboundLeadsCount: Number(metrics?.outboundLeadsCount ?? 0)
      };
    });

    return { count, rows };
  }

  async countReferredLeads({ organizationId, partnerId }) {
    if (!partnerId) return 0;
    return this._prisma.lead.count({
      where: { organizationId, referralPartnerId: partnerId }
    });
  }

  async countReferredCases({ organizationId, partnerId }) {
    if (!partnerId) return 0;
    return this._prisma.case.count({
      where: { organizationId, referralPartnerId: partnerId }
    });
  }

  async countActiveReferredCases({ organizationId, partnerId }) {
    if (!partnerId) return 0;
    return this._prisma.case.count({
      where: {
        organizationId,
        referralPartnerId: partnerId,
        status: { code: { notIn: ['archived', 'closed_archived', 'completed'] } }
      }
    });
  }

  async countCompletedReferredCases({ organizationId, partnerId }) {
    if (!partnerId) return 0;
    return this._prisma.case.count({
      where: {
        organizationId,
        referralPartnerId: partnerId,
        status: { code: 'completed' }
      }
    });
  }

  async findRecentReferredLeads({ organizationId, partnerId, limit = 10 }) {
    if (!partnerId) return [];
    return this._prisma.lead.findMany({
      where: { organizationId, referralPartnerId: partnerId },
      select: { id: true, status: { select: { code: true, name: true } }, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: limit
    });
  }

  async findRecentReferredCases({ organizationId, partnerId, limit = 10 }) {
    if (!partnerId) return [];
    return this._prisma.case.findMany({
      where: { organizationId, referralPartnerId: partnerId },
      select: { id: true, status: { select: { code: true, name: true } }, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: limit
    });
  }
}
