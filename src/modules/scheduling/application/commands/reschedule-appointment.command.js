import {
  AppointmentNotFoundError,
  AppointmentConflictError,
  AppointmentInvalidTimeError
} from '../../domain/scheduling.errors.js';
import { SchedulingEvents } from '../../domain/scheduling.events.js';

export class RescheduleAppointmentCommand {
  constructor({ schedulingRepo, unitOfWork, eventBus }) {
    this._schedulingRepo = schedulingRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ appointmentId, organizationId, date, startTime, endTime, durationMinutes, updatedBy }) {
    if (startTime >= endTime) throw new AppointmentInvalidTimeError();

    let eventToPublish = null;

    const result = await this._unitOfWork.run(async (transaction) => {
      const appointment = await this._schedulingRepo.findAppointmentById(appointmentId, organizationId);
      if (!appointment) throw new AppointmentNotFoundError();

      const conflict = await this._schedulingRepo.findConflict({
        organizationId,
        providerId: appointment.providerId,
        date,
        startTime,
        endTime,
        excludeId: appointmentId
      });

      if (conflict) throw new AppointmentConflictError();

      await this._schedulingRepo.updateAppointment(
        { appointmentDate: date, startTime, endTime, durationMinutes, updatedBy },
        { where: { id: appointmentId, organizationId }, transaction }
      );

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'appointment_rescheduled',
          description: `Appointment ${appointmentId} rescheduled to ${date} ${startTime} - ${endTime}`,
          entityType: 'appointment',
          entityId: appointmentId,
          userId: updatedBy,
          metadata: { previousDate: appointment.appointmentDate, newDate: date }
        },
        { transaction }
      );

      // Resolve the contact record — falls back to the lead's linked patient when the
      // appointment is booked against a lead instead of a direct patientId.
      const patient = appointment.patient ?? appointment.lead?.patient ?? null;
      const patientName = patient ? `${patient.firstName ?? ''} ${patient.lastName ?? ''}`.trim() || null : null;

      eventToPublish = SchedulingEvents.appointmentRescheduled(appointmentId, organizationId, {
        title: appointment.title,
        previousDate: appointment.appointmentDate,
        previousStart: appointment.startTime,
        previousEnd: appointment.endTime,
        newDate: date,
        newStartTime: startTime,
        newEndTime: endTime,
        providerName: appointment.provider?.name ?? null,
        patientName,
        recipientEmail: patient?.email ?? null
      });

      return { id: appointmentId, appointmentDate: date, startTime, endTime };
    });

    await this._eventBus.publish(eventToPublish);
    return result;
  }
}
