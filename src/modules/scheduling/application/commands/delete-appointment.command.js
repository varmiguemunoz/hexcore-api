import { AppointmentNotFoundError, AppointmentAlreadyCancelledError } from '../../domain/scheduling.errors.js';
import { SchedulingEvents } from '../../domain/scheduling.events.js';

export class DeleteAppointmentCommand {
  constructor({ schedulingRepo, unitOfWork, eventBus }) {
    this._schedulingRepo = schedulingRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ appointmentId, organizationId, deletedBy }) {
    let eventToPublish = null;

    const result = await this._unitOfWork.run(async (transaction) => {
      const appointment = await this._schedulingRepo.findAppointmentById(appointmentId, organizationId);
      if (!appointment) throw new AppointmentNotFoundError();
      if (appointment.status === 'cancelled') throw new AppointmentAlreadyCancelledError();

      await this._schedulingRepo.updateAppointment(
        {
          status: 'cancelled',
          deletedAt: new Date(),
          updatedBy: deletedBy
        },
        { where: { id: appointmentId, organizationId }, transaction }
      );

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'appointment_cancelled',
          description: `Appointment "${appointment.title}" on ${appointment.appointmentDate} was cancelled`,
          entityType: 'appointment',
          entityId: appointmentId,
          userId: deletedBy,
          metadata: { previousStatus: appointment.status }
        },
        { transaction }
      );

      const patient = appointment.patient;
      const patientName = patient ? `${patient.firstName ?? ''} ${patient.lastName ?? ''}`.trim() || null : null;

      eventToPublish = SchedulingEvents.appointmentCancelled(appointmentId, organizationId, {
        title: appointment.title,
        date: appointment.appointmentDate,
        patientName,
        recipientEmail: patient?.email ?? null
      });

      return { id: appointmentId, status: 'cancelled' };
    });

    await this._eventBus.publish(eventToPublish);
    return result;
  }
}
