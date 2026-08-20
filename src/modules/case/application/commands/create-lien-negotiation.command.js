import { LienNegotiationEntity } from '../../domain/lien-negotiation.entity.js';

export class CreateLienNegotiationCommand {
  constructor({ lienNegotiationRepo, caseActivityRepo, unitOfWork }) {
    this._lienNegotiationRepo = lienNegotiationRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ caseId, organizationId, originalAmount, proposedAmount, notes, createdBy }) {
    return this._unitOfWork.run(async (transaction) => {
      const caseItem = await this._lienNegotiationRepo.findCaseById({ caseId, organizationId }, { transaction });
      LienNegotiationEntity.assertCaseExists(caseItem);

      const data = LienNegotiationEntity.buildCreateData({
        organizationId,
        caseId,
        originalAmount,
        proposedAmount,
        notes,
        createdBy
      });

      const negotiation = await this._lienNegotiationRepo.createNegotiation(data, { transaction });

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'lien_negotiation_created',
          description: `Lien negotiation opened on case ${caseItem.caseNumber}`,
          entityType: 'case',
          entityId: caseId,
          userId: createdBy,
          metadata: {
            lienNegotiationId: negotiation.id,
            originalAmount: negotiation.originalAmount,
            proposedAmount: negotiation.proposedAmount
          }
        },
        { transaction }
      );

      return negotiation;
    });
  }
}
