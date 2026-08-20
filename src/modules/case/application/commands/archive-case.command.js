import { CaseNotFoundError, CaseAlreadyArchivedError } from '../../domain/case.errors.js';
import { CaseEvents } from '../../domain/case.events.js';

const ARCHIVED_STATUS_CODES = new Set(['archived', 'closed_archived']);

export class ArchiveCaseCommand {
  constructor({ caseRepo, caseActivityRepo, unitOfWork, eventBus }) {
    this._caseRepo = caseRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ caseId, organizationId, reason, notes, archivedBy }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const caseItem = await this._caseRepo.findCaseById({ caseId, organizationId }, { transaction });
      if (!caseItem) throw new CaseNotFoundError();

      const currentStatus = await this._caseRepo.findCaseStatusById(caseItem.statusId);
      if (currentStatus && ARCHIVED_STATUS_CODES.has(currentStatus.code)) {
        throw new CaseAlreadyArchivedError();
      }

      const archivedStatus = await this._caseRepo.findCaseStatusByCode('archived');

      await this._caseRepo.updateCase(
        {
          statusId: archivedStatus?.id ?? caseItem.statusId,
          archivedAt: new Date(),
          archiveReason: reason,
          archiveNotes: notes ?? null,
          archivedBy
        },
        { where: { id: caseId, organizationId }, transaction }
      );

      const description = notes
        ? `Case archived with reason: ${reason}. Notes: ${notes}`
        : `Case archived with reason: ${reason}`;

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'case_archived',
          description,
          entityType: 'case',
          entityId: caseId,
          userId: archivedBy,
          metadata: {
            reason,
            notes: notes ?? null,
            previousStatusCode: currentStatus?.code ?? null
          }
        },
        { transaction }
      );

      const archivedCase = await this._caseRepo.findCaseWithPatient({ caseId, organizationId }, { transaction });

      __eventsToPublish.push(CaseEvents.caseArchived(caseId, organizationId, reason, { caseNumber: archivedCase.caseNumber }));

      return {
        case: {
          id: archivedCase.id,
          caseNumber: archivedCase.caseNumber,
          statusId: archivedCase.statusId,
          archivedAt: archivedCase.archivedAt,
          archiveReason: archivedCase.archiveReason,
          archiveNotes: archivedCase.archiveNotes
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
