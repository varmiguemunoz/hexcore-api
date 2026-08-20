export class GetAttorneysQuery {
  constructor({ contactRepo }) {
    this._contactRepo = contactRepo;
  }

  async execute({ organizationId, limit = 100, search, sortBy = 'contactPersonName', sortOrder = 'asc' }) {
    return this._contactRepo.findAttorneys({ organizationId, limit, search, sortBy, sortOrder });
  }
}
