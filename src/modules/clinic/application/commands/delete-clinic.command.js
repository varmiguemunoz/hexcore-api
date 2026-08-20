import { ClinicNotFoundError } from '../../domain/clinic.errors.js';
import { ClinicEvents } from '../../domain/clinic.events.js';

export class DeleteClinicCommand {
  constructor({ clinicRepo, unitOfWork, eventBus }) {
    this._clinicRepo = clinicRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ clinicId, organizationId, deletedBy }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const clinic = await this._clinicRepo.findClinicById({ clinicId, organizationId }, { transaction });

      if (!clinic) {
        throw new ClinicNotFoundError();
      }

      await this._clinicRepo.deleteLinkedContact({ clinicId, organizationId }, { transaction });

      await this._clinicRepo.deleteClinic({ clinicId, organizationId, deletedBy }, { transaction });

      await this._clinicRepo.createActivity(
        {
          organizationId,
          action: 'clinic_deleted',
          description: `Clinic ${clinic.id} deleted`,
          entityType: 'clinic',
          entityId: clinicId,
          userId: deletedBy,
          metadata: { locationName: clinic.locationName }
        },
        { transaction }
      );

      __eventsToPublish.push(ClinicEvents.clinicDeleted(clinicId, organizationId, { locationName: clinic.locationName ?? null }));
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
