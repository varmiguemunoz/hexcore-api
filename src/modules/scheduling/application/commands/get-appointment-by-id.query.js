import { AppointmentNotFoundError } from '../../domain/scheduling.errors.js';

export class GetAppointmentByIdQuery {
  constructor({ schedulingRepo }) {
    this._schedulingRepo = schedulingRepo;
  }

  async execute({ appointmentId, organizationId }) {
    const appointment = await this._schedulingRepo.findAppointmentById(appointmentId, organizationId);
    if (!appointment) throw new AppointmentNotFoundError();

    return {
      appointment: {
        id: appointment.id,
        organizationId: appointment.organizationId,
        patientId: appointment.patientId,
        caseId: appointment.caseId,
        leadId: appointment.leadId,
        providerId: appointment.providerId,
        clinicLocationId: appointment.clinicLocationId,
        appointmentTypeId: appointment.appointmentTypeId,
        // `title`, `durationMinutes`, `color`, `internalNotes` removed — not in Appointment schema
        appointmentDate: appointment.appointmentDate,
        startTime: appointment.startTime,
        endTime: appointment.endTime,
        status: appointment.status,
        notes: appointment.notes,
        createdAt: appointment.createdAt,
        updatedAt: appointment.updatedAt,
        patient: appointment.patient
          ? {
              id: appointment.patient.id,
              firstName: appointment.patient.firstName,
              lastName: appointment.patient.lastName,
              phone: appointment.patient.phone,
              email: appointment.patient.email
            }
          : null,
        provider: appointment.provider
          ? {
              id: appointment.provider.id,
              name: appointment.provider.name,
              providerName: appointment.provider.name, // `providerName` alias; `name` is the field in SchProvider
              phone: appointment.provider.phone,
              role: appointment.provider.role,
              specialty: appointment.provider.specialty
              // `calendarColor` removed — not in SchProvider schema
            }
          : null,
        clinicLocation: appointment.clinicLocation
          ? {
              id: appointment.clinicLocation.id,
              name: appointment.clinicLocation.name,
              address: appointment.clinicLocation.address,
              phone: appointment.clinicLocation.phone,
              email: appointment.clinicLocation.email
            }
          : null,
        appointmentType: appointment.appointmentTypeRef
          ? {
              id: appointment.appointmentTypeRef.id,
              name: appointment.appointmentTypeRef.name,
              // `code` removed — not in SchAppointmentType schema
              color: appointment.appointmentTypeRef.color,
              duration: appointment.appointmentTypeRef.duration
            }
          : null
      }
    };
  }
}
