import { LienNegotiationEntity } from '../../domain/lien-negotiation.entity.js';
import { LienNegotiationNotPendingError } from '../../domain/lien-negotiation.errors.js';

export class UpdateLienNegotiationCommand {
  constructor({ lienNegotiationRepo, caseActivityRepo, unitOfWork }) {
    this._lienNegotiationRepo = lienNegotiationRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ caseId, organizationId, negotiationId, originalAmount, proposedAmount, notes, updatedBy }) {
    return this._unitOfWork.run(async (transaction) => {
      const caseItem = await this._lienNegotiationRepo.findCaseById({ caseId, organizationId }, { transaction });
      LienNegotiationEntity.assertCaseExists(caseItem);

      const existing = await this._lienNegotiationRepo.findNegotiationById(
        { negotiationId, caseId, organizationId },
        { transaction }
      );
      LienNegotiationEntity.assertExists(existing);
      LienNegotiationEntity.assertPending(existing);

      const data = LienNegotiationEntity.buildUpdateData({
        originalAmount,
        proposedAmount,
        notes,
        currentOriginalAmount: existing.originalAmount,
        currentProposedAmount: existing.proposedAmount
      });

      if (Object.keys(data).length === 0) return existing;

      const updated = await this._lienNegotiationRepo.updatePendingNegotiation(
        { negotiationId, caseId, organizationId, data },
        { transaction }
      );
      if (!updated) throw new LienNegotiationNotPendingError();

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'lien_negotiation_updated',
          description: `Lien negotiation #${negotiationId} updated on case ${caseItem.caseNumber}`,
          entityType: 'case',
          entityId: caseId,
          userId: updatedBy,
          changes: data,
          metadata: { lienNegotiationId: negotiationId }
        },
        { transaction }
      );

      return updated;
    });
  }
}
