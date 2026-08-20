import { AppointmentTypeCodeConflictError, AppointmentTypeNotFoundError } from '../../domain/scheduling.errors.js';
import { parseDuration } from '../../domain/scheduling.utils.js';

const APPOINTMENT_TYPE_UPDATE_FIELDS = ['name', 'code', 'color', 'description', 'price', 'requiresReferral', 'active'];

export class UpdateAppointmentTypeCommand {
  constructor({ schedulingRepo, schedulingConfigRepo, unitOfWork }) {
    this._schedulingRepo = schedulingRepo;
    this._schedulingConfigRepo = schedulingConfigRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ appointmentTypeId, organizationId, updatedBy, ...payload }) {
    return this._unitOfWork.run(async (transaction) => {
      const appointmentType = await this._schedulingConfigRepo.findAppointmentTypeById(
        appointmentTypeId,
        organizationId,
        { transaction }
      );
      if (!appointmentType) throw new AppointmentTypeNotFoundError();

      if (payload.code && payload.code !== appointmentType.code) {
        const existingByCode = await this._schedulingConfigRepo.findAppointmentTypeByCode(
          payload.code,
          organizationId,
          { transaction }
        );
        if (existingByCode && existingByCode.id !== appointmentType.id) {
          throw new AppointmentTypeCodeConflictError();
        }
      }

      const fieldsToUpdate = {};
      for (const field of APPOINTMENT_TYPE_UPDATE_FIELDS) {
        if (payload[field] !== undefined) fieldsToUpdate[field] = payload[field];
      }
      if (payload.duration !== undefined) fieldsToUpdate.duration = parseDuration(payload.duration);

      await this._schedulingConfigRepo.updateAppointmentType(
        { ...fieldsToUpdate, updatedBy },
        { where: { id: appointmentTypeId, organizationId }, transaction }
      );

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'appointment_type_updated',
          description: `Appointment type ${appointmentType.name} was updated`,
          entityType: 'appointment_type',
          entityId: appointmentTypeId,
          userId: updatedBy,
          metadata: { updatedFields: Object.keys(fieldsToUpdate) }
        },
        { transaction }
      );

      const updatedAppointmentType = await this._schedulingConfigRepo.findAppointmentTypeById(
        appointmentTypeId,
        organizationId,
        { transaction }
      );

      return { appointmentType: updatedAppointmentType };
    });
  }
}
