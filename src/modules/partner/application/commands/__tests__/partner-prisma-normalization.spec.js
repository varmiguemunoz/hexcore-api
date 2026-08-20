import { describe, expect, it, vi } from 'vitest';
import { GetAllPartnersQuery } from '../get-all-partners.query.js';
import { GetPartnerByIdQuery } from '../get-partner-by-id.query.js';

describe('Partner Prisma normalization', () => {
  it('formats partners list with soft-delete active flag', async () => {
    const partnerAnalyticsRepo = {
      findPartnersWithLeadMetrics: vi.fn().mockResolvedValue({
        count: 1,
        rows: [
          {
            id: 1,
            organizationName: 'Summit Ridge Group',
            partnerType: 'law_firm',
            relationshipStatus: 'active',
            deletedAt: null,
            inboundLeadsCount: 2,
            outboundLeadsCount: 3,
            addressLine1: '100 Main St',
            partnerContacts: [
              {
                id: 10,
                firstName: 'Andrea',
                lastName: 'Blake',
                isPrimary: true,
                roleId: 2,
                role: { id: 2, code: 'managing_partner', name: 'Managing Partner' }
              }
            ],
            practiceAreas: []
          }
        ]
      })
    };

    const query = new GetAllPartnersQuery({ partnerRepo: {}, partnerAnalyticsRepo });
    const result = await query.execute({ organizationId: 1, page: '1', limit: '10' });

    expect(result.partners[0]).toEqual(
      expect.objectContaining({
        id: 1,
        organizationName: 'Summit Ridge Group',
        partnerType: 'law_firm',
        relationshipStatus: 'active',
        active: true,
        primaryAddress: '100 Main St',
        inboundLeadsCount: 2,
        outboundLeadsCount: 3,
        contacts: [
          expect.objectContaining({
            firstName: 'Andrea',
            lastName: 'Blake',
            isPrimary: true
          })
        ],
        practiceAreas: []
      })
    );
  });

  it('formats partner details with partner_contacts and practice areas', async () => {
    const partnerRepo = {
      findPartnerByIdAndOrg: vi.fn().mockResolvedValue({
        id: 1,
        organizationName: 'Summit Ridge Group',
        deletedAt: null,
        addressLine1: '789 Legal Blvd',
        city: 'Miami',
        state: 'FL',
        zipCode: '33101',
        partnerContacts: [
          {
            id: 10,
            firstName: 'Andrea',
            lastName: 'Blake',
            directEmail: 'andrea.blake@summitridgelegal.com',
            isPrimary: true,
            roleId: 2,
            role: { id: 2, code: 'managing_partner', name: 'Managing Partner' }
          }
        ],
        practiceAreas: [
          {
            practiceAreaId: 1,
            practiceArea: { id: 1, code: 'personal_injury_mva', name: 'Personal Injury - MVA', displayOrder: 1 }
          }
        ]
      })
    };

    const query = new GetPartnerByIdQuery({ partnerRepo });
    const result = await query.execute({ partnerId: 1, organizationId: 1 });

    expect(result.partner).toEqual(
      expect.objectContaining({
        id: 1,
        organizationName: 'Summit Ridge Group',
        active: true,
        primaryAddress: expect.stringContaining('789 Legal Blvd'),
        practiceAreaIds: [1],
        contacts: [
          expect.objectContaining({
            id: 10,
            firstName: 'Andrea',
            role: expect.objectContaining({ code: 'managing_partner' })
          })
        ]
      })
    );
  });
});
