import { PartnerNotFoundError } from '../../domain/partner.errors.js';
import { formatPartnerForApi } from '../../domain/format-partner-response.js';

const KEY_CONTACTS_LIMIT = 5;
const ACTIVITIES_LIMIT = 20;
const RECENT_REFERRALS_LIMIT = 10;

function toDateOrEpoch(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function toPlain(modelOrObject) {
  if (!modelOrObject) return null;
  return typeof modelOrObject.get === 'function' ? modelOrObject.get({ plain: true }) : modelOrObject;
}

function sortByPrimaryThenRecency(a, b) {
  const aPrimary = a?.isPrimary === true ? 1 : 0;
  const bPrimary = b?.isPrimary === true ? 1 : 0;
  if (aPrimary !== bPrimary) return bPrimary - aPrimary;
  return toDateOrEpoch(b?.createdAt) - toDateOrEpoch(a?.createdAt);
}

export class GetPartnerHierarchyByIdQuery {
  constructor({ partnerRepo, partnerAnalyticsRepo }) {
    this._partnerRepo = partnerRepo;
    this._analyticsRepo = partnerAnalyticsRepo;
  }

  async execute({ partnerId, organizationId }) {
    const partner = await this._partnerRepo.findPartnerHierarchyById(partnerId, organizationId);
    if (!partner) throw new PartnerNotFoundError(`Partner with id ${partnerId} not found`);

    const activities = await this._partnerRepo.findPartnerActivities(partnerId, organizationId, {
      limit: ACTIVITIES_LIMIT
    });

    const formatted = formatPartnerForApi(partner);
    const keyContacts = (formatted.contacts || []).slice().sort(sortByPrimaryThenRecency).slice(0, KEY_CONTACTS_LIMIT);

    const activityHistory = activities.map((activity) => {
      const plainActivity = toPlain(activity);
      const plainUser = toPlain(plainActivity.user);
      return {
        id: plainActivity.id,
        type: plainActivity.type,
        title: plainActivity.title,
        description: plainActivity.description,
        metadata: plainActivity.metadata || null,
        userId: plainActivity.userId,
        userName: plainUser ? `${plainUser.firstName || ''} ${plainUser.lastName || ''}`.trim() || 'System' : 'System',
        createdAt: plainActivity.createdAt
      };
    });

    const [totalReferredLeads, totalConvertedCases, activeCases, completedCases, recentLeads, recentCases] =
      await Promise.all([
        this._analyticsRepo.countReferredLeads({ organizationId, partnerId }),
        this._analyticsRepo.countReferredCases({ organizationId, partnerId }),
        this._analyticsRepo.countActiveReferredCases({ organizationId, partnerId }),
        this._analyticsRepo.countCompletedReferredCases({ organizationId, partnerId }),
        this._analyticsRepo.findRecentReferredLeads({ organizationId, partnerId, limit: RECENT_REFERRALS_LIMIT }),
        this._analyticsRepo.findRecentReferredCases({ organizationId, partnerId, limit: RECENT_REFERRALS_LIMIT })
      ]);

    const conversionRate =
      totalReferredLeads > 0 ? Number(((totalConvertedCases / totalReferredLeads) * 100).toFixed(2)) : 0;

    const recent = [
      ...recentLeads.map((lead) => ({ type: 'lead', id: lead.id, status: lead.status, createdAt: lead.createdAt })),
      ...recentCases.map((caseItem) => ({
        type: 'case',
        id: caseItem.id,
        status: caseItem.status,
        createdAt: caseItem.createdAt
      }))
    ]
      .sort((a, b) => toDateOrEpoch(b.createdAt) - toDateOrEpoch(a.createdAt))
      .slice(0, RECENT_REFERRALS_LIMIT);

    return {
      partner: formatted,
      organizationDetails: {
        id: formatted.id,
        organizationId: formatted.organizationId,
        organizationName: formatted.organizationName,
        partnerType: formatted.partnerType,
        relationshipStatus: formatted.relationshipStatus,
        relationshipOwnerId: formatted.relationshipOwnerId,
        referralDirection: formatted.referralDirection,
        active: formatted.active,
        onboardingDate: formatted.onboardingDate,
        lastInteractionDate: formatted.lastInteractionDate,
        createdAt: formatted.createdAt,
        updatedAt: formatted.updatedAt
      },
      contactInformation: {
        mainPhone: formatted.mainPhone,
        faxNumber: formatted.faxNumber,
        generalEmail: formatted.generalEmail,
        websiteUrl: formatted.websiteUrl,
        primaryAddress: formatted.primaryAddress
      },
      profileAndPractice: {
        practiceAreas: formatted.practiceAreas,
        practiceAreaIds: formatted.practiceAreaIds,
        internalNotes: formatted.internalNotes,
        onboardingDate: formatted.onboardingDate
      },
      keyContacts,
      activityAndHistory: {
        activities: activityHistory,
        referrals: {
          summary: {
            totalReferredLeads,
            totalConvertedCases,
            conversionRate,
            activeCases,
            completedCases
          },
          recent
        }
      }
    };
  }
}
