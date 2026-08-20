import { PartnerNotFoundError } from '../../domain/partner.errors.js';

const DEFAULT_RECENT_LIMIT = 10;

function toDateOrEpoch(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

export class GetPartnerReferralStatsQuery {
  constructor({ partnerRepo, partnerAnalyticsRepo }) {
    this._partnerRepo = partnerRepo;
    this._analyticsRepo = partnerAnalyticsRepo;
  }

  async execute({ partnerId, organizationId, limit = DEFAULT_RECENT_LIMIT }) {
    const partner = await this._partnerRepo.findPartnerByIdAndOrg(partnerId, organizationId);
    if (!partner) throw new PartnerNotFoundError();

    const [totalReferredLeads, totalConvertedCases, activeCases, completedCases, recentLeads, recentCases] =
      await Promise.all([
        this._analyticsRepo.countReferredLeads({ organizationId, partnerId }),
        this._analyticsRepo.countReferredCases({ organizationId, partnerId }),
        this._analyticsRepo.countActiveReferredCases({ organizationId, partnerId }),
        this._analyticsRepo.countCompletedReferredCases({ organizationId, partnerId }),
        this._analyticsRepo.findRecentReferredLeads({ organizationId, partnerId, limit }),
        this._analyticsRepo.findRecentReferredCases({ organizationId, partnerId, limit })
      ]);

    const conversionRate =
      totalReferredLeads > 0 ? Number(((totalConvertedCases / totalReferredLeads) * 100).toFixed(2)) : 0;

    const normalizedLeads = recentLeads.map((lead) => ({
      type: 'lead',
      id: lead.id,
      status: lead.status,
      createdAt: lead.createdAt
    }));

    const normalizedCases = recentCases.map((caseItem) => ({
      type: 'case',
      id: caseItem.id,
      status: caseItem.status,
      createdAt: caseItem.createdAt
    }));

    const recent = [...normalizedLeads, ...normalizedCases]
      .sort((a, b) => toDateOrEpoch(b.createdAt) - toDateOrEpoch(a.createdAt))
      .slice(0, limit);

    return {
      summary: {
        totalReferredLeads,
        totalConvertedCases,
        conversionRate,
        activeCases,
        completedCases
      },
      recent
    };
  }
}
