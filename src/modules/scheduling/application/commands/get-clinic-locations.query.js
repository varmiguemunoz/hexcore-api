export class GetClinicLocationQuery {
  constructor({ schedulingConfigRepo }) {
    this._schedulingConfigRepo = schedulingConfigRepo;
  }

  async execute({ organizationId, page = 1, limit = 10, ...rest }) {
    const { count, rows } = await this._schedulingConfigRepo.findClinicLocations({
      organizationId,
      page,
      limit,
      ...rest
    });

    return {
      clinicLocations: rows,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit
      }
    };
  }
}
