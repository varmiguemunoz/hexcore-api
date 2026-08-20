import { ClinicLocationNotFoundError } from '../../domain/scheduling.errors.js';

export class DeleteClinicLocationCommand {
  constructor({ schedulingRepo, schedulingConfigRepo, unitOfWork }) {
    this._schedulingRepo = schedulingRepo;
    this._schedulingConfigRepo = schedulingConfigRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ clinicLocationId, organizationId, deletedBy }) {
    return this._unitOfWork.run(async (transaction) => {
      const clinicLocation = await this._schedulingConfigRepo.findClinicLocationById(clinicLocationId, organizationId, {
        transaction
      });
      if (!clinicLocation) throw new ClinicLocationNotFoundError();

      await this._schedulingConfigRepo.updateClinicLocation(
        { deletedAt: new Date(), updatedBy: deletedBy },
        { where: { id: clinicLocationId, organizationId }, transaction }
      );

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'clinic_location_deleted',
          description: `Clinic location ${clinicLocation.name} was deleted`,
          entityType: 'clinic_location',
          entityId: clinicLocationId,
          userId: deletedBy
        },
        { transaction }
      );

      return { id: clinicLocationId, deletedAt: new Date() };
    });
  }
}
