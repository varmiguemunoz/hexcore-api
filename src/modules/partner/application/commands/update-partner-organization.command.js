import { PartnerNotFoundError } from '../../domain/partner.errors.js';
import { PartnerEvents } from '../../domain/partner.events.js';
import { buildPartnerWritePayload } from '../../domain/partner-payload.js';
import { assertPracticeAreasAllowed, validatePracticeAreaIds } from '../../domain/partner-contact-sync.js';
import { formatPartnerPrimaryAddress } from '../../domain/parse-partner-primary-address.js';

export class UpdatePartnerOrganizationCommand {
  constructor({ partnerRepo, caseActivityRepo, unitOfWork, eventBus }) {
    this._partnerRepo = partnerRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ partnerId, organizationId, updatedBy, practiceAreaIds, ...orgData }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const opts = { transaction };
      const partner = await this._partnerRepo.findPartnerByIdAndOrg(partnerId, organizationId, opts);
      if (!partner) throw new PartnerNotFoundError();

      const nextPartnerType = orgData.partnerType ?? partner.partnerType;

      if (practiceAreaIds !== undefined) {
        await assertPracticeAreasAllowed(nextPartnerType, practiceAreaIds);
        const validatedIds = await validatePracticeAreaIds(this._partnerRepo, practiceAreaIds, opts);
        await this._partnerRepo.replacePartnerPracticeAreas(
          { partnerId, organizationId, practiceAreaIds: validatedIds },
          opts
        );
      } else if (orgData.partnerType && orgData.partnerType !== 'law_firm') {
        await this._partnerRepo.replacePartnerPracticeAreas({ partnerId, organizationId, practiceAreaIds: [] }, opts);
      }

      const payload = buildPartnerWritePayload({ ...orgData, updatedBy });
      if (Object.keys(payload).length > 0) {
        await this._partnerRepo.updatePartner(partnerId, organizationId, payload, opts);
      }

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'partner_organization_updated',
          description: `Organization information of ${partner.organizationName} was updated`,
          entityType: 'partner',
          entityId: partnerId,
          userId: updatedBy,
          metadata: { updatedFields: Object.keys(orgData) }
        },
        opts
      );

      const updated = await this._partnerRepo.findPartnerOrganization(partnerId, organizationId, opts);

      __eventsToPublish.push(PartnerEvents.partnerOrganizationUpdated({ id: partnerId, organizationId }));

      return {
        partner: {
          ...updated,
          primaryAddress: formatPartnerPrimaryAddress(updated)
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
