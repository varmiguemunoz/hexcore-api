import { PartnerNotFoundError } from '../../domain/partner.errors.js';
import { PartnerEvents } from '../../domain/partner.events.js';
import { buildPartnerWritePayload } from '../../domain/partner-payload.js';
import { formatPartnerForApi } from '../../domain/format-partner-response.js';

export class UpdatePartnerContactCommand {
  constructor({ partnerRepo, caseActivityRepo, unitOfWork, eventBus }) {
    this._partnerRepo = partnerRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ partnerId, organizationId, updatedBy, ...payload }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const opts = { transaction };
      const partner = await this._partnerRepo.findPartnerByIdAndOrg(partnerId, organizationId, opts);
      if (!partner) throw new PartnerNotFoundError();

      const partnerPayload = buildPartnerWritePayload({ ...payload, updatedBy });
      if (Object.keys(partnerPayload).length > 0) {
        await this._partnerRepo.updatePartner(partnerId, organizationId, partnerPayload, opts);
      }

      const updatedPartner = await this._partnerRepo.findPartnerByIdAndOrg(partnerId, organizationId, opts);
      const formatted = formatPartnerForApi(updatedPartner);

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'partner_contact_updated',
          description: `Contact section of partner ${partner.organizationName} was updated`,
          entityType: 'partner',
          entityId: partnerId,
          userId: updatedBy,
          metadata: { section: 'contact', updatedFields: Object.keys(payload) }
        },
        opts
      );

      __eventsToPublish.push(PartnerEvents.partnerUpdated({ id: partnerId, organizationId, section: 'contact' }));

      return {
        contactInformation: {
          id: formatted.id,
          mainPhone: formatted.mainPhone,
          faxNumber: formatted.faxNumber,
          generalEmail: formatted.generalEmail,
          websiteUrl: formatted.websiteUrl,
          primaryAddress: formatted.primaryAddress,
          updatedAt: formatted.updatedAt
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
