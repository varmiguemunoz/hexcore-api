import { AppointmentTypeNotFoundError } from '../../domain/scheduling.errors.js';

export class DeleteAppointmentTypeCommand {
  constructor({ schedulingRepo, schedulingConfigRepo, unitOfWork }) {
    this._schedulingRepo = schedulingRepo;
    this._schedulingConfigRepo = schedulingConfigRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ appointmentTypeId, organizationId, deletedBy }) {
    return this._unitOfWork.run(async (transaction) => {
      const appointmentType = await this._schedulingConfigRepo.findAppointmentTypeById(
        appointmentTypeId,
        organizationId,
        { transaction }
      );
      if (!appointmentType) throw new AppointmentTypeNotFoundError();

      await this._schedulingConfigRepo.updateAppointmentType(
        { deletedAt: new Date(), updatedBy: deletedBy },
        { where: { id: appointmentTypeId, organizationId }, transaction }
      );

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'appointment_type_deleted',
          description: `Appointment type ${appointmentType.name} was deleted`,
          entityType: 'appointment_type',
          entityId: appointmentTypeId,
          userId: deletedBy
        },
        { transaction }
      );

      return { id: appointmentTypeId, deletedAt: new Date() };
    });
  }
}
