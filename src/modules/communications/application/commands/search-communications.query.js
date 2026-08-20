export class SearchCommunicationsQuery {
  constructor({ commRepo }) {
    this._commRepo = commRepo;
  }

  async execute({ organizationId, query, page, limit }) {
    if (!query || !String(query).trim()) {
      return { data: [], total: 0, page, limit };
    }

    return this._commRepo.searchConversations({
      organizationId,
      query: String(query).trim(),
      page,
      limit
    });
  }
}
