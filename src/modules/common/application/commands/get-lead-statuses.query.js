export class GetLeadStatusesQuery {
  constructor({ commonRepository }) {
    this._commonRepository = commonRepository;
  }

  async execute() {
    return this._commonRepository.findActiveLeadStatuses();
  }
}
