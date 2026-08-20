import { PartnerNotFoundError } from '../../domain/partner.errors.js';
import { PartnerEvents } from '../../domain/partner.events.js';
import { buildPartnerWritePayload } from '../../domain/partner-payload.js';
import { assertPracticeAreasAllowed, validatePracticeAreaIds } from '../../domain/partner-contact-sync.js';
import { formatPartnerForApi } from '../../domain/format-partner-response.js';

export class UpdatePartnerProfileCommand {
  constructor({ partnerRepo, caseActivityRepo, unitOfWork, eventBus }) {
    this._partnerRepo = partnerRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ partnerId, organizationId, updatedBy, practiceAreaIds, ...profileFields }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const opts = { transaction };
      const partner = await this._partnerRepo.findPartnerByIdAndOrg(partnerId, organizationId, opts);
      if (!partner) throw new PartnerNotFoundError();

      if (practiceAreaIds !== undefined) {
        await assertPracticeAreasAllowed(partner.partnerType, practiceAreaIds);
        const validatedIds = await validatePracticeAreaIds(this._partnerRepo, practiceAreaIds, opts);
        await this._partnerRepo.replacePartnerPracticeAreas(
          { partnerId, organizationId, practiceAreaIds: validatedIds },
          opts
        );
      }

      const payload = buildPartnerWritePayload({ ...profileFields, updatedBy });
      if (Object.keys(payload).length > 0) {
        await this._partnerRepo.updatePartner(partnerId, organizationId, payload, opts);
      }

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'partner_profile_updated',
          description: `Profile section of partner ${partner.organizationName} was updated`,
          entityType: 'partner',
          entityId: partnerId,
          userId: updatedBy
        },
        opts
      );

      const refreshed = await this._partnerRepo.findPartnerByIdAndOrg(partnerId, organizationId, opts);

      __eventsToPublish.push(PartnerEvents.partnerUpdated({ id: partnerId, organizationId, section: 'profile' }));

      return { profileInformation: formatPartnerForApi(refreshed) };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
