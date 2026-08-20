import { PartnerNotFoundError } from '../../domain/partner.errors.js';
import { PartnerEvents } from '../../domain/partner.events.js';
import { buildPartnerWritePayload } from '../../domain/partner-payload.js';
import {
  assertContactsValid,
  assertPracticeAreasAllowed,
  validatePracticeAreaIds
} from '../../domain/partner-contact-sync.js';
import { formatPartnerForApi } from '../../domain/format-partner-response.js';

export class UpdatePartnerCommand {
  constructor({ partnerRepo, caseActivityRepo, unitOfWork, eventBus, contactSyncService }) {
    this._repo = partnerRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
    this._contactSyncService = contactSyncService;
  }

  async execute({ id, organizationId, updatedBy, contacts, practiceAreaIds, ...rest }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const opts = { transaction };
      const existingPartner = await this._repo.findPartnerByIdAndOrg(id, organizationId, opts);
      if (!existingPartner) throw new PartnerNotFoundError();

      const nextPartnerType = rest.partnerType ?? existingPartner.partnerType;

      if (practiceAreaIds !== undefined) {
        await assertPracticeAreasAllowed(nextPartnerType, practiceAreaIds);
        const validatedIds = await validatePracticeAreaIds(this._repo, practiceAreaIds, opts);
        await this._repo.replacePartnerPracticeAreas(
          { partnerId: id, organizationId, practiceAreaIds: validatedIds },
          opts
        );
      } else if (rest.partnerType && rest.partnerType !== 'law_firm') {
        await this._repo.replacePartnerPracticeAreas({ partnerId: id, organizationId, practiceAreaIds: [] }, opts);
      }

      const partnerPayload = buildPartnerWritePayload({ ...rest, updatedBy });
      if (Object.keys(partnerPayload).length > 0) {
        await this._repo.updatePartner(id, organizationId, partnerPayload, opts);
      }

      if (contacts !== undefined) {
        const normalizedContacts = await assertContactsValid(this._repo, contacts, opts);
        await this._repo.replacePartnerContacts(
          { partnerId: id, organizationId, createdBy: updatedBy, contacts: normalizedContacts },
          opts
        );

        if (this._contactSyncService) {
          for (const kc of normalizedContacts) {
            await this._contactSyncService.syncPersonal(
              {
                organizationId,
                createdFrom: 'partner',
                sourceId: id,
                firstName: kc.firstName,
                lastName: kc.lastName,
                email: kc.directEmail,
                phone: kc.directPhone
              },
              opts
            );
          }
        }
      }

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'partner_updated',
          description: `Partner "${existingPartner.organizationName}" was updated`,
          entityType: 'partner',
          entityId: id,
          userId: updatedBy
        },
        opts
      );

      const partner = await this._repo.findPartnerByIdAndOrg(id, organizationId, opts);
      __eventsToPublish.push(PartnerEvents.partnerUpdated({ id, organizationId }, { organizationName: existingPartner.organizationName ?? null }));

      return { partner: formatPartnerForApi(partner) };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
