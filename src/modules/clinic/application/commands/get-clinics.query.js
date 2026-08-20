export class GetClinicsQuery {
  constructor({ clinicRepo }) {
    this._clinicRepo = clinicRepo;
  }

  async execute({ organizationId, page, limit, search, sortBy, sortOrder, status }) {
    const { count, rows } = await this._clinicRepo.findClinics({
      organizationId,
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      status
    });

    return {
      clinics: rows,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit
      }
    };
  }
}
