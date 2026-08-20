import { describe, expect, it, vi } from 'vitest';
import { SearchRepository } from '../search.repository.js';

function makeRepository(partners = []) {
  const prisma = {
    partner: {
      findMany: vi.fn().mockResolvedValue(partners)
    }
  };

  return {
    prisma,
    repository: new SearchRepository({ prisma })
  };
}

describe('SearchRepository', () => {
  it('does not use string contains on partnerType for email partner searches', async () => {
    const { prisma, repository } = makeRepository();

    await repository.searchPartners({
      organizationId: 8,
      query: 'miguel@scyllatech.com',
      limit: 3
    });

    const query = prisma.partner.findMany.mock.calls[0][0];

    expect(query.where.OR).toEqual([
      { organizationName: { contains: 'miguel@scyllatech.com', mode: 'insensitive' } },
      { mainPhone: { contains: 'miguel@scyllatech.com', mode: 'insensitive' } },
      { generalEmail: { contains: 'miguel@scyllatech.com', mode: 'insensitive' } },
      { websiteUrl: { contains: 'miguel@scyllatech.com', mode: 'insensitive' } }
    ]);
  });

  it('uses enum-safe partnerType filters and matched fields for partner type searches', async () => {
    const { prisma, repository } = makeRepository([
      {
        id: 1,
        organizationName: 'Acme Law',
        partnerType: 'law_firm',
        relationshipStatus: 'active',
        mainPhone: '555-1234',
        generalEmail: 'info@acme.test',
        websiteUrl: null
      }
    ]);

    const results = await repository.searchPartners({
      organizationId: 8,
      query: 'law firm',
      limit: 3
    });

    const query = prisma.partner.findMany.mock.calls[0][0];

    expect(query.where.OR).toContainEqual({ partnerType: { in: ['law_firm'] } });
    expect(results[0].matchedFields).toContain('partnerType');
  });
});
