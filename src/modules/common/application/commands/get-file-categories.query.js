export class GetFileCategoriesQuery {
  constructor({ commonRepository }) {
    this._commonRepository = commonRepository;
  }

  async execute({ organizationId }) {
    return this._commonRepository.findActiveCaseFileCategoriesByOrganizationId(organizationId);
  }
}
