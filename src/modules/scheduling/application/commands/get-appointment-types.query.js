export class GetAppointmentTypesQuery {
  constructor({ schedulingConfigRepo }) {
    this._schedulingConfigRepo = schedulingConfigRepo;
  }

  async execute({ organizationId, page = 1, limit = 10 }) {
    const { count, rows } = await this._schedulingConfigRepo.findAppointmentTypes(organizationId, { page, limit });

    return {
      appointmentTypes: rows,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit
      }
    };
  }
}
