export class GetMedicalPracticeAreasQuery {
  constructor({ commonRepository }) {
    this._commonRepository = commonRepository;
  }

  async execute() {
    return this._commonRepository.findActiveMedicalPracticeAreas();
  }
}
