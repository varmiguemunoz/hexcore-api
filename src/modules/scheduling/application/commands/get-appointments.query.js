export class GetAppointmentsQuery {
  constructor({ schedulingRepo }) {
    this._schedulingRepo = schedulingRepo;
  }

  async execute({ organizationId, page, limit, date, providerId, status, search }) {
    const { count, rows } = await this._schedulingRepo.findAppointments({
      organizationId,
      page,
      limit,
      date,
      providerId,
      status,
      search
    });

    return {
      total: count,
      page,
      limit,
      appointments: rows.map((appointment) => this.#formatAppointment(appointment))
    };
  }

  #formatAppointment(appointment) {
    const patient = appointment.patient;
    const provider = appointment.provider;
    const clinicLocation = appointment.clinicLocation;
    const appointmentType = appointment.appointmentTypeRef;

    return {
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
      patient: patient
        ? {
            id: patient.id,
            firstName: patient.firstName,
            lastName: patient.lastName,
            phone: patient.phone,
            email: patient.email
          }
        : null,
      provider: provider
        ? {
            id: provider.id,
            name: provider.name,
            providerName: provider.name,
            phone: provider.phone,
            role: provider.role,
            specialty: provider.specialty
            // `calendarColor` removed — not in SchProvider schema
          }
        : null,
      clinicLocation: clinicLocation
        ? {
            id: clinicLocation.id,
            name: clinicLocation.name,
            address: clinicLocation.address,
            phone: clinicLocation.phone,
            email: clinicLocation.email
          }
        : null,
      appointmentType: appointmentType
        ? {
            id: appointmentType.id,
            name: appointmentType.name,
            // `code` removed — not in SchAppointmentType schema
            color: appointmentType.color,
            duration: appointmentType.duration
          }
        : null
    };
  }
}
