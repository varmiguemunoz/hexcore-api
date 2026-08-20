export class GetOrgOwnerEmailQuery {
  constructor({ commRepo }) {
    this._commRepo = commRepo;
  }

  async execute({ organizationId }) {
    return this._commRepo.getOrgOwnerEmail({ organizationId });
  }
}
