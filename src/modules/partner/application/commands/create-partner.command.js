import { PartnerAlreadyExistsError, PartnerContactConflictError } from '../../domain/partner.errors.js';
import { PartnerEvents } from '../../domain/partner.events.js';
import { buildPartnerWritePayload } from '../../domain/partner-payload.js';
import {
  assertContactsValid,
  assertPracticeAreasAllowed,
  validatePracticeAreaIds
} from '../../domain/partner-contact-sync.js';
import { formatPartnerForApi } from '../../domain/format-partner-response.js';

export class CreatePartnerCommand {
  constructor({ partnerRepo, clinicRepo, caseActivityRepo, unitOfWork, eventBus, contactSyncService }) {
    this._repo = partnerRepo;
    this._clinicRepo = clinicRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
    this._contactSyncService = contactSyncService;
  }

  async execute(partnerData) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const opts = { transaction };
      const {
        organizationId,
        createdBy,
        organizationName,
        partnerType,
        generalEmail,
        mainPhone,
        contacts,
        practiceAreaIds
      } = partnerData;

      const existing = await this._repo.findPartnerByOrgName(organizationName, organizationId, opts);
      if (existing) throw new PartnerAlreadyExistsError();

      const normalizedEmail = String(generalEmail || '')
        .trim()
        .toLowerCase();
      const normalizedPhone = String(mainPhone || '').trim();

      if (normalizedEmail) {
        const emailInPartner = await this._repo.findActivePartnerByEmail(
          { organizationId, email: normalizedEmail },
          opts
        );
        if (emailInPartner) throw new PartnerContactConflictError('Email already exists in an active partner.');

        const emailInClinic = await this._clinicRepo.findClinicByEmail(
          { organizationId, email: normalizedEmail },
          opts
        );
        if (emailInClinic) throw new PartnerContactConflictError('Email already exists in an active clinic.');
      }

      if (normalizedPhone) {
        const phoneInPartner = await this._repo.findActivePartnerByPhone(
          { organizationId, phone: normalizedPhone },
          opts
        );
        if (phoneInPartner) throw new PartnerContactConflictError('Phone already exists in an active partner.');

        const phoneInClinic = await this._clinicRepo.findClinicByPhone(
          { organizationId, phone: normalizedPhone },
          opts
        );
        if (phoneInClinic) throw new PartnerContactConflictError('Phone already exists in an active clinic.');
      }

      await assertPracticeAreasAllowed(partnerType, practiceAreaIds);
      const validatedPracticeAreaIds = await validatePracticeAreaIds(this._repo, practiceAreaIds, opts);
      const normalizedContacts = await assertContactsValid(this._repo, contacts, opts);

      const partnerPayload = buildPartnerWritePayload({
        ...partnerData,
        organizationId,
        createdBy,
        generalEmail: normalizedEmail,
        mainPhone: normalizedPhone
      });

      const newPartner = await this._repo.createPartner(partnerPayload, opts);

      if (this._contactSyncService) {
        await this._contactSyncService.syncBusiness(
          {
            organizationId,
            createdFrom: 'partner',
            sourceId: newPartner.id,
            companyName: organizationName,
            companyType: partnerType ?? null,
            email: normalizedEmail,
            phone: normalizedPhone
          },
          opts
        );
      }

      if (validatedPracticeAreaIds.length > 0) {
        await this._repo.replacePartnerPracticeAreas(
          {
            partnerId: newPartner.id,
            organizationId,
            practiceAreaIds: validatedPracticeAreaIds
          },
          opts
        );
      }

      if (normalizedContacts.length > 0) {
        await this._repo.replacePartnerContacts(
          {
            partnerId: newPartner.id,
            organizationId,
            createdBy,
            contacts: normalizedContacts
          },
          opts
        );

        if (this._contactSyncService) {
          for (const kc of normalizedContacts) {
            await this._contactSyncService.syncPersonal(
              {
                organizationId,
                createdFrom: 'partner',
                sourceId: newPartner.id,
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
          action: 'partner_created',
          description: `New partner "${organizationName}" created`,
          entityType: 'partner',
          entityId: newPartner.id,
          userId: createdBy
        },
        opts
      );

      const partner = await this._repo.findPartnerById(newPartner.id, opts);

      __eventsToPublish.push(PartnerEvents.partnerCreated(newPartner));

      return {
        partner: formatPartnerForApi(partner),
        contactsCreated: normalizedContacts.length
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
