import { AppointmentNotFoundError, AppointmentAlreadyCancelledError } from '../../domain/scheduling.errors.js';
import { SchedulingEvents } from '../../domain/scheduling.events.js';

export class UpdateAppointmentStatusCommand {
  constructor({ schedulingRepo, unitOfWork, eventBus }) {
    this._schedulingRepo = schedulingRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ appointmentId, organizationId, status, updatedBy }) {
    let eventToPublish = null;

    const result = await this._unitOfWork.run(async (transaction) => {
      const appointment = await this._schedulingRepo.findAppointmentById(appointmentId, organizationId);
      if (!appointment) throw new AppointmentNotFoundError();
      if (appointment.status === 'cancelled') throw new AppointmentAlreadyCancelledError();

      await this._schedulingRepo.updateAppointment(
        { status, updatedBy },
        { where: { id: appointmentId, organizationId }, transaction }
      );

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'appointment_status_changed',
          description: `Appointment "${appointment.title}" status changed to ${status}`,
          entityType: 'appointment',
          entityId: appointmentId,
          userId: updatedBy,
          metadata: { previousStatus: appointment.status, newStatus: status }
        },
        { transaction }
      );

      eventToPublish = SchedulingEvents.appointmentStatusChanged(appointmentId, organizationId, status);

      return { id: appointmentId, status };
    });

    await this._eventBus.publish(eventToPublish);
    return result;
  }
}
