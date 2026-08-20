import { LienNegotiationEntity } from '../../domain/lien-negotiation.entity.js';
import { LienNegotiationNotPendingError } from '../../domain/lien-negotiation.errors.js';

export class ApproveLienNegotiationCommand {
  constructor({ lienNegotiationRepo, caseActivityRepo, unitOfWork }) {
    this._lienNegotiationRepo = lienNegotiationRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ caseId, organizationId, negotiationId, finalAmount, approvedBy }) {
    return this._unitOfWork.run(async (transaction) => {
      const caseItem = await this._lienNegotiationRepo.findCaseById({ caseId, organizationId }, { transaction });
      LienNegotiationEntity.assertCaseExists(caseItem);

      const existing = await this._lienNegotiationRepo.findNegotiationById(
        { negotiationId, caseId, organizationId },
        { transaction }
      );
      LienNegotiationEntity.assertExists(existing);
      LienNegotiationEntity.assertPending(existing);

      const organization = await this._lienNegotiationRepo.findOrganizationById(organizationId, { transaction });
      const minSettlementPercent = organization?.lienMinSettlementPercent;

      const { data, settlementPercent } = LienNegotiationEntity.buildApproveData({
        originalAmount: existing.originalAmount,
        finalAmount,
        minSettlementPercent,
        approvedBy
      });

      const updated = await this._lienNegotiationRepo.updatePendingNegotiation(
        { negotiationId, caseId, organizationId, data },
        { transaction }
      );
      if (!updated) throw new LienNegotiationNotPendingError();

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'lien_negotiation_approved',
          description:
            `Lien negotiation #${negotiationId} approved on case ${caseItem.caseNumber}` +
            ` at ${updated.finalAmount} (${settlementPercent}% of original)`,
          entityType: 'case',
          entityId: caseId,
          userId: approvedBy,
          metadata: {
            lienNegotiationId: negotiationId,
            originalAmount: updated.originalAmount,
            finalAmount: updated.finalAmount,
            settlementPercent,
            minSettlementPercent
          }
        },
        { transaction }
      );

      return { ...updated, settlementPercent };
    });
  }
}
