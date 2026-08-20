export class GetProvidersQuery {
  constructor({ schedulingRepo }) {
    this._schedulingRepo = schedulingRepo;
  }

  async execute({ organizationId, page = 1, limit = 10 }) {
    const { count, rows } = await this._schedulingRepo.findProvidersWithLocation(organizationId, { page, limit });

    return {
      providers: rows,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit
      }
    };
  }
}
