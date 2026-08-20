export class GetCaseStatusesQuery {
  constructor({ commonRepository }) {
    this._commonRepository = commonRepository;
  }

  async execute() {
    return this._commonRepository.findActiveCaseStatuses();
  }
}
