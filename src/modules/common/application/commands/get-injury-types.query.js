export class GetInjuryTypesQuery {
  constructor({ commonRepository }) {
    this._commonRepository = commonRepository;
  }

  async execute() {
    return this._commonRepository.findActiveInjuryTypes();
  }
}
