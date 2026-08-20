export class GetPracticeAreasQuery {
  constructor({ commonRepository }) {
    this._commonRepository = commonRepository;
  }

  async execute() {
    return this._commonRepository.findActivePracticeAreas();
  }
}
