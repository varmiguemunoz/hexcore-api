import {
  AppointmentNotFoundError,
  AppointmentInvalidTimeError,
  AppointmentTypeNotFoundError,
  ClinicLocationNotFoundError,
  ProviderNotFoundError
} from '../../domain/scheduling.errors.js';
import { SchedulingEvents } from '../../domain/scheduling.events.js';
import { calcDurationMinutes } from '../../domain/scheduling.utils.js';

export class UpdateAppointmentCommand {
  constructor({ schedulingRepo, schedulingConfigRepo, unitOfWork, eventBus }) {
    this._schedulingRepo = schedulingRepo;
    this._schedulingConfigRepo = schedulingConfigRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ appointmentId, organizationId, updatedBy, ...updateData }) {
    if (updateData.startTime && updateData.endTime) {
      if (updateData.startTime >= updateData.endTime) throw new AppointmentInvalidTimeError();
    }

    let eventToPublish = null;

    const result = await this._unitOfWork.run(async (transaction) => {
      const appointment = await this._schedulingRepo.findAppointmentById(appointmentId, organizationId);
      if (!appointment) throw new AppointmentNotFoundError();

      const payload = { ...updateData };

      if (payload.providerId !== undefined) {
        const provider = await this._schedulingRepo.findProviderById(payload.providerId, organizationId, {
          transaction
        });
        if (!provider) throw new ProviderNotFoundError();
      }

      if (payload.appointmentType !== undefined) {
        const appointmentType = await this._schedulingConfigRepo.findAppointmentTypeById(
          payload.appointmentType,
          organizationId,
          {
            transaction
          }
        );
        if (!appointmentType) throw new AppointmentTypeNotFoundError();
        payload.appointmentTypeId = appointmentType.id;
        delete payload.appointmentType;
      }

      if (payload.clinicLocationId !== undefined && payload.clinicLocationId !== null) {
        const clinicLocation = await this._schedulingConfigRepo.findClinicLocationById(
          payload.clinicLocationId,
          organizationId,
          { transaction }
        );
        if (!clinicLocation) throw new ClinicLocationNotFoundError();
      }

      if (payload.startTime && payload.endTime) {
        payload.durationMinutes = calcDurationMinutes(payload.startTime, payload.endTime);
      }

      await this._schedulingRepo.updateAppointment(
        { ...payload, updatedBy },
        { where: { id: appointmentId, organizationId }, transaction }
      );

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'appointment_updated',
          description: `Appointment "${appointment.title}" was updated`,
          entityType: 'appointment',
          entityId: appointmentId,
          userId: updatedBy,
          metadata: { updatedFields: Object.keys(payload) }
        },
        { transaction }
      );

      eventToPublish = SchedulingEvents.appointmentUpdated(appointmentId, organizationId);

      const updated = await this._schedulingRepo.findAppointmentById(appointmentId, organizationId);
      return { appointment: updated };
    });

    await this._eventBus.publish(eventToPublish);
    return result;
  }
}
