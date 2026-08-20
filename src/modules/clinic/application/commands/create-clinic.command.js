import { Clinic } from '../../domain/entities/clinic.entity.js';
import { ClinicEvents } from '../../domain/clinic.events.js';
import { normalizeClinicPersistFields } from '../../domain/clinic.normalizer.js';

export class CreateClinicCommand {
  constructor({ clinicRepo, unitOfWork, eventBus, contactSyncService }) {
    this._clinicRepo = clinicRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
    this._contactSyncService = contactSyncService;
  }

  async execute({ organizationId, createdBy, email, phone, medicalPracticeAreaIds = [], ...fields }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const normalizedEmail = Clinic.normalizeEmail(email);
      const normalizedPhone = Clinic.normalizePhone(phone);

      if (normalizedEmail) {
        const [emailInClinic, emailInPartner] = await Promise.all([
          this._clinicRepo.findClinicByEmail({ email: normalizedEmail, organizationId }, { transaction }),
          this._clinicRepo.findPartnerByEmail({ email: normalizedEmail, organizationId }, { transaction })
        ]);
        Clinic.assertEmailNotConflicting(emailInClinic, emailInPartner);
      }

      if (normalizedPhone) {
        const [phoneInClinic, phoneInPartner] = await Promise.all([
          this._clinicRepo.findClinicByPhone({ phone: normalizedPhone, organizationId }, { transaction }),
          this._clinicRepo.findPartnerByPhone({ phone: normalizedPhone, organizationId }, { transaction })
        ]);
        Clinic.assertPhoneNotConflicting(phoneInClinic, phoneInPartner);
      }

      const persistFields = normalizeClinicPersistFields(fields);
      const newClinic = await this._clinicRepo.createClinic(
        { organizationId, createdBy, email: normalizedEmail, phone: normalizedPhone, ...persistFields },
        { transaction }
      );

      if (this._contactSyncService) {
        await this._contactSyncService.syncBusiness(
          {
            organizationId,
            createdFrom: 'clinic',
            sourceId: newClinic.id,
            companyName: fields.locationName ?? null,
            contactPersonName: fields.providerName ?? null,
            email: normalizedEmail,
            phone: normalizedPhone
          },
          { transaction }
        );
      }

      await this._clinicRepo.replaceClinicMedicalPracticeAreas(
        { clinicId: newClinic.id, organizationId, medicalPracticeAreaIds },
        { transaction }
      );

      await this._clinicRepo.createActivity(
        {
          organizationId,
          action: 'clinic_created',
          description: `Clinic ${newClinic.id} created`,
          entityType: 'clinic',
          entityId: newClinic.id,
          userId: createdBy,
          metadata: { locationName: fields.locationName }
        },
        { transaction }
      );

      const clinic = await this._clinicRepo.findClinicHierarchyById(
        { clinicId: newClinic.id, organizationId },
        { transaction }
      );
      __eventsToPublish.push(
        ClinicEvents.clinicCreated(newClinic.id, organizationId, { locationName: fields.locationName ?? null })
      );

      return { clinic };
    });

    for (const event of __eventsToPublish) await this._eventBus.publish(event);
    return result;
  }
}
