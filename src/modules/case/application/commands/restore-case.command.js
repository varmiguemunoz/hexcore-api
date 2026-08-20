import { CaseNotFoundError, CaseNotArchivedError } from '../../domain/case.errors.js';
import { CaseEvents } from '../../domain/case.events.js';

const ARCHIVED_STATUS_CODES = new Set(['archived', 'closed_archived']);

export class RestoreCaseCommand {
  constructor({ caseRepo, caseActivityRepo, unitOfWork, eventBus }) {
    this._caseRepo = caseRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ caseId, organizationId, reason, notes, restoredBy }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const caseItem = await this._caseRepo.findCaseById({ caseId, organizationId }, { transaction });
      if (!caseItem) throw new CaseNotFoundError();

      const currentStatus = await this._caseRepo.findCaseStatusById(caseItem.statusId);
      if (!currentStatus || !ARCHIVED_STATUS_CODES.has(currentStatus.code)) {
        throw new CaseNotArchivedError();
      }

      const newCaseStatus = await this._caseRepo.findCaseStatusByCode('new_case');

      await this._caseRepo.updateCase(
        {
          statusId: newCaseStatus?.id ?? caseItem.statusId,
          archivedAt: null,
          archivedBy: null,
          archiveReason: null,
          archiveNotes: null
        },
        { where: { id: caseId, organizationId }, transaction }
      );

      const description = notes
        ? `Archived case was restored. Reason: ${reason ?? 'not specified'}. Notes: ${notes}`
        : reason
          ? `Archived case was restored. Reason: ${reason}`
          : 'Archived case was restored';

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'case_restored',
          description,
          entityType: 'case',
          entityId: caseId,
          userId: restoredBy,
          metadata: {
            previousStatusCode: currentStatus.code,
            reason: reason ?? null,
            notes: notes ?? null
          }
        },
        { transaction }
      );

      const restoredCase = await this._caseRepo.findCaseWithPatient({ caseId, organizationId }, { transaction });

      __eventsToPublish.push(
        CaseEvents.caseRestored(caseId, organizationId, { reason: reason ?? null, notes: notes ?? null })
      );

      return {
        case: {
          id: restoredCase.id,
          caseNumber: restoredCase.caseNumber,
          statusId: restoredCase.statusId,
          updatedAt: restoredCase.updatedAt,
          restoreReason: reason ?? null,
          restoreNotes: notes ?? null
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
