import { A2pRegistrationEntity } from '../../domain/entities/a2p-registration.entity.js';

export class ResubmitA2pCampaignCommand {
  constructor({ commRepo, unitOfWork }) {
    this._commRepo = commRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ organizationId, campaign, attestedByUserId }) {
    const existing = await this._commRepo.getA2pRegistration({ organizationId });
    A2pRegistrationEntity.assertCanResubmitCampaign(existing);

    const wizardPayload = { ...existing.wizardPayload, campaign };
    const wizardRawData = { ...(existing.wizardRawData ?? {}), 'campaign-details': campaign };

    const reg = await this._unitOfWork.run(async (transaction) => {
      const updated = await this._commRepo.updateA2pRegistration(
        {
          organizationId,
          data: {
            status: 'PENDING_BRAND_APPROVAL',
            campaignSid: null,
            campaignStatus: null,
            campaignFailureCount: 0,
            errorMessage: null,
            wizardPayload,
            wizardRawData
          }
        },
        { transaction }
      );

      await this._commRepo.createA2pConsentAttestation(
        {
          organizationId,
          leadSource: campaign.leadSource,
          leadSourceDescription: campaign.leadSourceDescription,
          consentConfirmed: campaign.consentConfirmed,
          campaignSnapshot: {
            useCase: campaign.useCase,
            description: campaign.description,
            messageFlow: campaign.messageFlow,
            messageSamples: campaign.messageSamples,
            hasEmbeddedLinks: campaign.hasEmbeddedLinks,
            hasEmbeddedPhone: campaign.hasEmbeddedPhone,
            optInKeywords: campaign.optInKeywords,
            optOutKeywords: campaign.optOutKeywords,
            helpKeywords: campaign.helpKeywords,
            optInMessage: campaign.optInMessage,
            optOutMessage: campaign.optOutMessage,
            helpMessage: campaign.helpMessage,
            privacyPolicyUrl: campaign.privacyPolicyUrl,
            termsAndConditionsUrl: campaign.termsAndConditionsUrl
          },
          attestedByUserId
        },
        { transaction }
      );

      return updated;
    });

    return reg.toJSON();
  }
}
