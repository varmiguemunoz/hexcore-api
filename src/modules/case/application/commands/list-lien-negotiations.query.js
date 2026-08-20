import { LienNegotiationEntity } from '../../domain/lien-negotiation.entity.js';

export class ListLienNegotiationsQuery {
  constructor({ lienNegotiationRepo }) {
    this._lienNegotiationRepo = lienNegotiationRepo;
  }

  async execute({ caseId, organizationId, status, page = 1, limit = 20 }) {
    const caseItem = await this._lienNegotiationRepo.findCaseById({ caseId, organizationId });
    LienNegotiationEntity.assertCaseExists(caseItem);

    return this._lienNegotiationRepo.listNegotiationsForCase({
      caseId,
      organizationId,
      status,
      page,
      limit
    });
  }
}
