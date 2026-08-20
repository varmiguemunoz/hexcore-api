import {
  AppointmentConflictError,
  AppointmentInvalidTimeError,
  AppointmentTypeNotFoundError,
  ClinicLocationNotFoundError,
  ProviderNotFoundError
} from '../../domain/scheduling.errors.js';
import { SchedulingEvents } from '../../domain/scheduling.events.js';
import { calcDurationMinutes } from '../../domain/scheduling.utils.js';

export class CreateAppointmentCommand {
  constructor({ schedulingRepo, schedulingConfigRepo, unitOfWork, eventBus }) {
    this._schedulingRepo = schedulingRepo;
    this._schedulingConfigRepo = schedulingConfigRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ organizationId, createdBy, ...appointmentData }) {
    this.#validateTimes(appointmentData.startTime, appointmentData.endTime);

    let eventToPublish = null;

    const result = await this._unitOfWork.run(async (transaction) => {
      const { appointmentType, clinicLocationId, ...appointmentPayload } = appointmentData;

      const provider = await this._schedulingRepo.findProviderById(appointmentPayload.providerId, organizationId, {
        transaction
      });

      if (!provider) throw new ProviderNotFoundError();

      const appointmentTypeRef = await this._schedulingConfigRepo.findAppointmentTypeById(
        appointmentType,
        organizationId,
        { transaction }
      );
      if (!appointmentTypeRef) throw new AppointmentTypeNotFoundError();

      if (clinicLocationId !== undefined && clinicLocationId !== null) {
        const clinicLocation = await this._schedulingConfigRepo.findClinicLocationById(
          clinicLocationId,
          organizationId,
          {
            transaction
          }
        );
        if (!clinicLocation) throw new ClinicLocationNotFoundError();
      }

      const conflict = await this._schedulingRepo.findConflict({
        organizationId,
        providerId: appointmentPayload.providerId,
        date: appointmentPayload.appointmentDate ?? appointmentPayload.date,
        startTime: appointmentPayload.startTime,
        endTime: appointmentPayload.endTime
      });

      if (conflict) throw new AppointmentConflictError();

      const { startTime, endTime } = appointmentPayload;

      const appointment = await this._schedulingRepo.createAppointment(
        {
          ...appointmentPayload,
          title: appointmentTypeRef.name,
          durationMinutes: calcDurationMinutes(startTime, endTime),
          appointmentTypeId: appointmentTypeRef.id,
          clinicLocationId: clinicLocationId ?? null,
          organizationId,
          createdBy
        },
        { transaction }
      );

      let patient = await this._schedulingRepo.findPatientById(appointment.patientId, { transaction });
      if (!patient && appointmentPayload.leadId) {
        const lead = await this._schedulingRepo.findLeadWithPatientById(appointmentPayload.leadId, { transaction });
        patient = lead?.patient ?? null;
      }

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'appointment_created',
          description: `New appointment "${appointment.title}" scheduled for ${appointment.appointmentDate}`,
          entityType: 'appointment',
          entityId: appointment.id,
          userId: createdBy
        },
        { transaction }
      );

      const patientName = patient ? `${patient.firstName ?? ''} ${patient.lastName ?? ''}`.trim() || null : null;

      eventToPublish = SchedulingEvents.appointmentCreated(appointment.id, organizationId, {
        title: appointment.title,
        date: appointment.appointmentDate,
        startTime: appointment.startTime,
        endTime: appointment.endTime,
        providerName: provider.name ?? null,
        patientName,
        recipientEmail: patient?.email ?? null
      });

      const created = await this._schedulingRepo.findAppointmentById(appointment.id, organizationId);
      return { appointment: created };
    });

    await this._eventBus.publish(eventToPublish);
    return result;
  }

  #validateTimes(startTime, endTime) {
    if (startTime >= endTime) throw new AppointmentInvalidTimeError();
  }
}
