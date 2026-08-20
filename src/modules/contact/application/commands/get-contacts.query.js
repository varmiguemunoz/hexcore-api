export class GetContactsQuery {
  constructor({ contactRepo }) {
    this._contactRepo = contactRepo;
  }

  async execute({ organizationId, page, limit, search, type, companyType, source, sortBy, sortOrder }) {
    const { count, rows } = await this._contactRepo.findContacts({
      organizationId,
      page,
      limit,
      search,
      type,
      companyType,
      source,
      sortBy,
      sortOrder
    });

    return {
      contacts: rows,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit
      }
    };
  }
}
