import { describe, expect, it, vi } from 'vitest';
import { PartnerAnalyticsRepository } from '../partner-analytics.repository.js';

function makeRepository() {
  const prisma = {
    partner: {
      count: vi.fn().mockResolvedValue(0),
      findMany: vi.fn().mockResolvedValue([])
    },
    $queryRaw: vi.fn()
  };

  return {
    prisma,
    repository: new PartnerAnalyticsRepository({ prisma })
  };
}

describe('PartnerAnalyticsRepository', () => {
  it('does not use string contains on partnerType for non-type searches', async () => {
    const { prisma, repository } = makeRepository();

    await repository.findPartnersWithLeadMetrics({
      organizationId: 8,
      search: 'miguel@scyllatech.com'
    });

    const query = prisma.partner.findMany.mock.calls[0][0];

    expect(query.where.OR).toEqual([
      { organizationName: { contains: 'miguel@scyllatech.com', mode: 'insensitive' } },
      { mainPhone: { contains: 'miguel@scyllatech.com', mode: 'insensitive' } },
      { generalEmail: { contains: 'miguel@scyllatech.com', mode: 'insensitive' } }
    ]);
  });

  it('uses enum-safe partnerType filters for partner type searches', async () => {
    const { prisma, repository } = makeRepository();

    await repository.findPartnersWithLeadMetrics({
      organizationId: 8,
      search: 'law firm'
    });

    const query = prisma.partner.findMany.mock.calls[0][0];

    expect(query.where.OR).toContainEqual({ partnerType: { in: ['law_firm'] } });
  });
});
