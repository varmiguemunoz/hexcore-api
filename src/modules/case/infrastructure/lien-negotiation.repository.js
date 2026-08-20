import { getPrismaClient, normalizeRecord, normalizeRecords } from './case-repository.helpers.js';

const NEGOTIATION_INCLUDE = {
  case: {
    select: { id: true, caseNumber: true, organizationId: true }
  }
};

export class LienNegotiationRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findCaseById({ caseId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.case.findFirst({
        where: { id: caseId, organizationId, deletedAt: null },
        select: { id: true, caseNumber: true, organizationId: true }
      })
    );
  }

  async findOrganizationById(organizationId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.organization.findFirst({
        where: { id: organizationId, deletedAt: null },
        select: { id: true, lienMinSettlementPercent: true }
      })
    );
  }

  async findNegotiationById({ negotiationId, caseId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.lienNegotiation.findFirst({
        where: { id: negotiationId, caseId, organizationId },
        include: NEGOTIATION_INCLUDE
      })
    );
  }

  async listNegotiationsForCase({ caseId, organizationId, status, page = 1, limit = 20 }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const where = { caseId, organizationId };
    if (status) where.status = status;

    const [count, rows] = await Promise.all([
      prisma.lienNegotiation.count({ where }),
      prisma.lienNegotiation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      })
    ]);

    return { count, rows: normalizeRecords(rows) };
  }

  async createNegotiation(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(await prisma.lienNegotiation.create({ data }));
  }

  async updatePendingNegotiation({ negotiationId, caseId, organizationId, data }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const result = await prisma.lienNegotiation.updateMany({
      where: { id: negotiationId, caseId, organizationId, status: 'pending' },
      data
    });
    if (result.count === 0) return null;
    return normalizeRecord(
      await prisma.lienNegotiation.findFirst({
        where: { id: negotiationId, caseId, organizationId }
      })
    );
  }
}
