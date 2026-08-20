import { ClinicNotFoundError } from '../../domain/clinic.errors.js';
import { ClinicEvents } from '../../domain/clinic.events.js';
import { normalizeClinicPersistFields } from '../../domain/clinic.normalizer.js';

export class UpdateClinicProviderCommand {
  constructor({ clinicRepo, unitOfWork, eventBus }) {
    this._clinicRepo = clinicRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ clinicId, organizationId, updatedBy, ...providerData }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const clinic = await this._clinicRepo.findClinicById({ clinicId, organizationId }, { transaction });

      if (!clinic) {
        throw new ClinicNotFoundError();
      }

      const fields = { ...normalizeClinicPersistFields(providerData), updatedBy };
      await this._clinicRepo.updateClinicProvider(fields, {
        where: { id: clinicId, organizationId },
        transaction
      });

      await this._clinicRepo.updateLinkedContact({
        clinicId,
        organizationId,
        fields: {
          providerName: providerData.providerName,
          email: providerData.email,
          phone: providerData.phone
        },
        transaction
      });

      await this._clinicRepo.createActivity(
        {
          organizationId,
          action: 'clinic_provider_updated',
          description: `Clinic ${clinic.id} provider fields updated`,
          entityType: 'clinic',
          entityId: Number(clinicId),
          userId: updatedBy,
          metadata: { updatedFields: Object.keys(providerData) }
        },
        { transaction }
      );

      const updated = await this._clinicRepo.findClinicProvider({ clinicId, organizationId }, { transaction });

      __eventsToPublish.push(ClinicEvents.clinicProviderUpdated(clinicId, organizationId));

      return { clinic: updated };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
