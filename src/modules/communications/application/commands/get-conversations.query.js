export class GetConversationsQuery {
  constructor({ commRepo }) {
    this._commRepo = commRepo;
  }

  async execute({ organizationId, assignedToId, status, unreadOnly, tags, page = 1, limit = 20 }) {
    return this._commRepo.getConversations({
      organizationId,
      assignedToId,
      status,
      unreadOnly,
      tags,
      page,
      limit
    });
  }
}
