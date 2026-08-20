import {
  getBrandRegistration,
  createCampaign,
  getCampaign,
  getCustomerProfile,
  getTrustProduct
} from '../../../../shared/infrastructure/sms/twilio-trusthub.client.js';
import { logger, safeError } from '../../../../shared/infrastructure/logging/logger.js';
import { CAMPAIGN_FAILURE_THRESHOLD } from '../../domain/entities/a2p-registration.entity.js';

const syncLogger = logger.child({ module: 'a2p-status-sync' });

const CAMPAIGN_CREATION_SOURCE_STATUSES = ['PENDING_BRAND_APPROVAL', 'CAMPAIGN_FAILED'];

function isTransientTwilioError(err) {
  const status = err?.status;
  return !status || status >= 500;
}

async function syncCustomerProfileStatus({ commRepo, organizationId, reg }) {
  if (!reg.needsCustomerProfileSync()) return { reg, transientFailure: false };

  try {
    const profile = await getCustomerProfile({ customerProfileSid: reg.customerProfileSid });
    if (profile.status === reg.customerProfileStatus) return { reg, transientFailure: false };

    const data = { customerProfileStatus: profile.status };
    if (profile.status === 'twilio-rejected') {
      data.status = 'FAILED';
      data.errorMessage = 'Business profile was rejected by Twilio during compliance review. Update your business details and retry.';
    }

    reg = await commRepo.updateA2pRegistration({ organizationId, data });
    return { reg, transientFailure: false };
  } catch (err) {
    syncLogger.error('Failed to sync A2P customer profile status', {
      operation: 'a2p.status-sync',
      organizationId,
      error: safeError(err)
    });
    return { reg, transientFailure: true };
  }
}

async function syncTrustProductStatus({ commRepo, organizationId, reg }) {
  if (!reg.needsTrustProductSync()) return { reg, transientFailure: false };

  try {
    const product = await getTrustProduct({ trustProductSid: reg.trustProductSid });
    if (product.status === reg.trustProductStatus) return { reg, transientFailure: false };

    const data = { trustProductStatus: product.status };
    if (product.status === 'twilio-rejected') {
      data.status = 'FAILED';
      data.errorMessage = 'A2P Trust Product was rejected by Twilio during compliance review. Update your campaign details and retry.';
    }

    reg = await commRepo.updateA2pRegistration({ organizationId, data });
    return { reg, transientFailure: false };
  } catch (err) {
    syncLogger.error('Failed to sync A2P trust product status', {
      operation: 'a2p.status-sync',
      organizationId,
      error: safeError(err)
    });
    return { reg, transientFailure: true };
  }
}

async function syncBrandStatus({ commRepo, organizationId, reg }) {
  if (!reg.isBrandPending()) return reg;

  const brand = await getBrandRegistration({ brandSid: reg.brandSid });

  if (brand.status !== reg.brandStatus) {
    reg = await commRepo.updateA2pRegistration({
      organizationId,
      data:
        brand.status === 'FAILED'
          ? { brandStatus: brand.status, status: 'BRAND_FAILED' }
          : { brandStatus: brand.status }
    });
  }

  return reg;
}

async function attemptCampaignCreation({ commRepo, organizationId, reg }) {
  if (!reg.canAttemptCampaignCreation()) return { reg, transientFailure: false };

  const campaign = reg.wizardPayload?.campaign;
  if (!campaign) return { reg, transientFailure: false };

  const claimed = await commRepo.claimCampaignCreation({
    organizationId,
    fromStatuses: CAMPAIGN_CREATION_SOURCE_STATUSES
  });
  if (!claimed) return { reg, transientFailure: false };

  try {
    const created = await createCampaign({
      messagingServiceSid: reg.messagingServiceSid,
      brandRegistrationSid: reg.brandSid,
      description: campaign.description,
      messageSamples: campaign.messageSamples,
      usAppToPersonUsecase: campaign.useCase,
      hasEmbeddedLinks: campaign.hasEmbeddedLinks ?? false,
      hasEmbeddedPhone: campaign.hasEmbeddedPhone ?? false,
      messageFlow: campaign.messageFlow,
      optInKeywords: campaign.optInKeywords,
      optOutKeywords: campaign.optOutKeywords,
      helpKeywords: campaign.helpKeywords,
      optInMessage: campaign.optInMessage,
      optOutMessage: campaign.optOutMessage,
      helpMessage: campaign.helpMessage,
      privacyPolicyUrl: campaign.privacyPolicyUrl,
      termsAndConditionsUrl: campaign.termsAndConditionsUrl
    });

    reg = await commRepo.updateA2pRegistration({
      organizationId,
      data: { campaignSid: created.sid, status: 'ACTIVE', campaignFailureCount: 0, errorMessage: null }
    });

    return { reg, transientFailure: false };
  } catch (campaignError) {
    const transient = isTransientTwilioError(campaignError);
    const nextFailureCount = transient ? (reg.campaignFailureCount ?? 0) + 1 : CAMPAIGN_FAILURE_THRESHOLD;
    const stillRetryable = transient && nextFailureCount < CAMPAIGN_FAILURE_THRESHOLD;

    reg = await commRepo.updateA2pRegistration({
      organizationId,
      data: {
        status: stillRetryable ? 'PENDING_BRAND_APPROVAL' : 'CAMPAIGN_FAILED',
        campaignFailureCount: nextFailureCount,
        errorMessage: campaignError.message
      }
    });

    return { reg, transientFailure: stillRetryable };
  }
}

function formatCampaignErrors(errors) {
  if (!Array.isArray(errors) || errors.length === 0) {
    return 'The A2P campaign registration was rejected by the carrier.';
  }
  return errors
    .map((e) => {
      if (typeof e === 'string') return e;
      const code = e?.code ?? e?.errorCode;
      const message = e?.message ?? e?.description ?? JSON.stringify(e);
      return code ? `[${code}] ${message}` : message;
    })
    .join('; ');
}

async function syncCampaignVerification({ commRepo, organizationId, reg }) {
  if (!reg.campaignSid || reg.campaignStatus === 'VERIFIED') {
    return { reg, transientFailure: false };
  }

  try {
    const campaign = await getCampaign({
      messagingServiceSid: reg.messagingServiceSid,
      campaignSid: reg.campaignSid
    });

    if (campaign.campaignStatus === reg.campaignStatus) {
      return { reg, transientFailure: false };
    }

    if (campaign.campaignStatus === 'VERIFIED') {
      reg = await commRepo.updateA2pRegistration({
        organizationId,
        data: { campaignStatus: campaign.campaignStatus, errorMessage: null }
      });
    } else if (campaign.campaignStatus === 'FAILED' || campaign.campaignStatus === 'SUSPENDED') {
      reg = await commRepo.updateA2pRegistration({
        organizationId,
        data: {
          campaignStatus: campaign.campaignStatus,
          status: 'CAMPAIGN_FAILED',
          errorMessage: formatCampaignErrors(campaign.errors)
        }
      });
    } else {
      reg = await commRepo.updateA2pRegistration({
        organizationId,
        data: { campaignStatus: campaign.campaignStatus }
      });
    }

    return { reg, transientFailure: false };
  } catch (err) {
    syncLogger.error('Failed to sync A2P campaign verification status', {
      operation: 'a2p.status-sync',
      organizationId,
      error: safeError(err)
    });
    return { reg, transientFailure: true };
  }
}

export async function syncA2pBrandAndCampaign({ commRepo, organizationId, reg }) {
  const profileResult = await syncCustomerProfileStatus({ commRepo, organizationId, reg });
  if (profileResult.transientFailure) return profileResult;
  reg = profileResult.reg;
  if (reg.status === 'FAILED') return { reg, transientFailure: false };

  const trustResult = await syncTrustProductStatus({ commRepo, organizationId, reg });
  if (trustResult.transientFailure) return trustResult;
  reg = trustResult.reg;
  if (reg.status === 'FAILED') return { reg, transientFailure: false };

  try {
    reg = await syncBrandStatus({ commRepo, organizationId, reg });
  } catch (err) {
    syncLogger.error('Failed to sync A2P brand status', {
      operation: 'a2p.status-sync',
      organizationId,
      error: safeError(err)
    });
    return { reg, transientFailure: true };
  }

  let creationResult;
  try {
    creationResult = await attemptCampaignCreation({ commRepo, organizationId, reg });
  } catch (err) {
    syncLogger.error('Failed to sync A2P campaign status', {
      operation: 'a2p.status-sync',
      organizationId,
      error: safeError(err)
    });
    return { reg, transientFailure: true };
  }

  if (creationResult.transientFailure) {
    return creationResult;
  }

  return syncCampaignVerification({ commRepo, organizationId, reg: creationResult.reg });
}
