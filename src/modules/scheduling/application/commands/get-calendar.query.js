export class GetCalendarQuery {
  constructor({ schedulingRepo }) {
    this._schedulingRepo = schedulingRepo;
  }

  async execute({ organizationId, startDate, endDate, providerIds, page = 1, limit = 200 }) {
    const result = await this._schedulingRepo.findAppointmentsByRange({
      organizationId,
      startDate,
      endDate,
      providerIds,
      page,
      limit
    });

    const grouped = {};

    for (const apt of result.rows) {
      const pid = apt.providerId;
      if (!grouped[pid]) grouped[pid] = {};
      if (!grouped[pid][apt.date]) grouped[pid][apt.date] = [];
      grouped[pid][apt.date].push(this.#formatAppointment(apt));
    }

    return {
      appointments: result.rows.map((a) => this.#formatAppointment(a)),
      grouped,
      pagination: { page: result.page, limit: result.limit, total: result.count, hasMore: result.hasMore }
    };
  }

  #formatAppointment(apt) {
    return {
      id: apt.id,
      organizationId: apt.organizationId,
      // `title`, `date`, `durationMinutes`, `color` removed — not in Appointment schema
      appointmentDate: apt.appointmentDate,
      startTime: apt.startTime,
      endTime: apt.endTime,
      status: apt.status,
      appointmentTypeId: apt.appointmentTypeId,
      providerId: apt.providerId,
      clinicLocationId: apt.clinicLocationId,
      providerName: apt.provider?.providerName ?? apt.provider?.name ?? null,
      provider: apt.provider
        ? {
            id: apt.provider.id,
            name: apt.provider.name,
            providerName: apt.provider.providerName ?? apt.provider.name,
            phone: apt.provider.phone,
            role: apt.provider.role,
            specialty: apt.provider.specialty,
            calendarColor: apt.provider.calendarColor
          }
        : null,
      clinicLocation: apt.clinicLocation
        ? {
            id: apt.clinicLocation.id,
            name: apt.clinicLocation.name,
            address: apt.clinicLocation.address,
            phone: apt.clinicLocation.phone,
            email: apt.clinicLocation.email
          }
        : null,
      appointmentType: apt.appointmentTypeRef
        ? {
            id: apt.appointmentTypeRef.id,
            name: apt.appointmentTypeRef.name,
            code: apt.appointmentTypeRef.code,
            color: apt.appointmentTypeRef.color,
            duration: apt.appointmentTypeRef.duration
          }
        : null,
      patient: apt.patient
        ? {
            id: apt.patient.id,
            firstName: apt.patient.firstName,
            lastName: apt.patient.lastName,
            phone: apt.patient.phone
          }
        : null
    };
  }
}
