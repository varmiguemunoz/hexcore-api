import { CaseNotFoundError, CaseStatusTransitionNotAllowedError } from '../../domain/case.errors.js';
import { CaseEvents } from '../../domain/case.events.js';

const ARCHIVED_STATUS_CODES = new Set(['archived', 'closed_archived']);

export class UpdateCaseStatusCommand {
  constructor({ caseRepo, caseRepository, caseActivityRepo, unitOfWork, eventBus }) {
    this._caseRepository = caseRepository || caseRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ caseId, organizationId, status, notes, updatedBy }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const caseItem = await this._caseRepository.findCaseById({ caseId, organizationId }, { transaction });
      if (!caseItem) throw new CaseNotFoundError();

      if (status && ARCHIVED_STATUS_CODES.has(status)) {
        throw new CaseStatusTransitionNotAllowedError(status);
      }

      const currentStatus = await this._caseRepository.findCaseStatusById(caseItem.statusId);

      const caseData = {};

      if (status !== undefined) {
        const newStatus = await this._caseRepository.findCaseStatusByCode(status);
        if (newStatus) caseData.statusId = newStatus.id;
      }

      if (notes !== undefined) caseData.notes = notes;
      caseData.updatedBy = updatedBy;

      await this._caseRepository.updateCase(caseData, {
        where: { id: caseId, organizationId },
        transaction
      });

      const changedLabels = [];
      if (status !== undefined) changedLabels.push(`status: ${currentStatus?.code ?? '?'} → ${status}`);

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'case_status_changed',
          description: notes || `Case ${changedLabels.join(', ')}`,
          entityType: 'case',
          entityId: caseId,
          userId: updatedBy,
          metadata: {
            previousStatusCode: currentStatus?.code ?? null,
            newStatusCode: status ?? currentStatus?.code ?? null,
            notes: notes ?? null
          }
        },
        { transaction }
      );

      const updatedCase = await this._caseRepository.findCaseById({ caseId, organizationId }, { transaction });

      if (this._eventBus) {
        __eventsToPublish.push(
          CaseEvents.caseStatusChanged(caseId, organizationId, {
            previousStatusCode: currentStatus?.code ?? null,
            newStatusCode: status ?? null,
            notes: notes ?? null
          })
        );
      }

      return {
        statusInformation: {
          id: updatedCase.id,
          statusId: updatedCase.statusId,
          updatedAt: updatedCase.updatedAt,
          notes: updatedCase.notes ?? null
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
