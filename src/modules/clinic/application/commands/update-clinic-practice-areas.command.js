import { ClinicNotFoundError } from '../../domain/clinic.errors.js';
import { ClinicEvents } from '../../domain/clinic.events.js';

export class UpdateClinicPracticeAreasCommand {
  constructor({ clinicRepo, unitOfWork, eventBus }) {
    this._clinicRepo = clinicRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ clinicId, organizationId, updatedBy, medicalPracticeAreaIds }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const clinic = await this._clinicRepo.findClinicById({ clinicId, organizationId }, { transaction });
      if (!clinic) throw new ClinicNotFoundError();

      await this._clinicRepo.replaceClinicMedicalPracticeAreas(
        { clinicId, organizationId, medicalPracticeAreaIds },
        { transaction }
      );

      await this._clinicRepo.updateClinic({ updatedBy }, { where: { id: clinicId, organizationId }, transaction });

      const updatedClinic = await this._clinicRepo.findClinicHierarchyById(
        { clinicId, organizationId },
        { transaction }
      );

      await this._clinicRepo.createActivity(
        {
          organizationId,
          action: 'clinic_medical_practice_areas_updated',
          description: `Clinic ${updatedClinic.id} medical practice areas updated`,
          entityType: 'clinic',
          entityId: updatedClinic.id,
          userId: updatedBy,
          metadata: { medicalPracticeAreaIds }
        },
        { transaction }
      );

      __eventsToPublish.push(ClinicEvents.clinicUpdated(clinicId, organizationId));

      return { clinic: updatedClinic };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
