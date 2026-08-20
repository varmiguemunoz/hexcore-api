import { ClinicLocationNotFoundError } from '../../domain/scheduling.errors.js';

const CLINIC_LOCATION_UPDATE_FIELDS = ['name', 'address', 'phone', 'email', 'businessHours', 'active'];

export class UpdateClinicLocationCommand {
  constructor({ schedulingRepo, schedulingConfigRepo, unitOfWork }) {
    this._schedulingRepo = schedulingRepo;
    this._schedulingConfigRepo = schedulingConfigRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ clinicLocationId, organizationId, updatedBy, ...payload }) {
    return this._unitOfWork.run(async (transaction) => {
      const clinicLocation = await this._schedulingConfigRepo.findClinicLocationById(clinicLocationId, organizationId, {
        transaction
      });
      if (!clinicLocation) throw new ClinicLocationNotFoundError();

      const fieldsToUpdate = {};
      for (const field of CLINIC_LOCATION_UPDATE_FIELDS) {
        if (payload[field] !== undefined) fieldsToUpdate[field] = payload[field];
      }

      await this._schedulingConfigRepo.updateClinicLocation(
        { ...fieldsToUpdate, updatedBy },
        { where: { id: clinicLocationId, organizationId }, transaction }
      );

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'clinic_location_updated',
          description: `Clinic location ${clinicLocation.name} was updated`,
          entityType: 'clinic_location',
          entityId: clinicLocationId,
          userId: updatedBy,
          metadata: { updatedFields: Object.keys(fieldsToUpdate) }
        },
        { transaction }
      );

      const updatedClinicLocation = await this._schedulingConfigRepo.findClinicLocationById(
        clinicLocationId,
        organizationId,
        {
          transaction
        }
      );

      return { clinicLocation: updatedClinicLocation };
    });
  }
}
