import { CaseNotFoundError } from '../../domain/case.errors.js';
import { CaseEvents } from '../../domain/case.events.js';

export class AddCaseNoteCommand {
  constructor({ caseRepo, caseActivityRepo, unitOfWork, eventBus }) {
    this._caseRepo = caseRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ caseId, organizationId, description, createdBy }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const caseItem = await this._caseRepo.findCaseById({ caseId, organizationId }, { transaction });
      if (!caseItem) throw new CaseNotFoundError();

      const note = await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'note_added',
          description,
          entityType: 'case',
          entityId: caseId,
          userId: createdBy
        },
        { transaction }
      );

      await this._caseRepo.updateCase({ notes: description }, { where: { id: caseId, organizationId }, transaction });

      __eventsToPublish.push(CaseEvents.caseNoteAdded(caseId, organizationId, note.id));

      return {
        note: {
          id: note.id,
          action: note.action,
          description: note.description,
          createdAt: note.createdAt
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
