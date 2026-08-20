export class GetCommContactsQuery {
  constructor({ commRepo }) {
    this._commRepo = commRepo;
  }

  async execute({ organizationId, search, type, page = 1, limit = 20 }) {
    return this._commRepo.getContacts({ organizationId, search, type, page, limit });
  }
}
