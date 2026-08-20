import { CaseNotFoundError } from '../../domain/case.errors.js';
import { CaseEvents } from '../../domain/case.events.js';

export class DeleteCaseCommand {
  constructor({ caseRepo, caseActivityRepo, caseTreatmentRepo, caseFileRepo, unitOfWork, eventBus, deleteFromS3 }) {
    this._caseRepo = caseRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._caseTreatmentRepo = caseTreatmentRepo;
    this._caseFileRepo = caseFileRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
    this._deleteFromS3 = deleteFromS3;
  }

  async #cleanupFilesInS3(files) {
    const summary = { attempted: files.length, deleted: 0, failed: [] };

    for (const file of files) {
      try {
        await this._deleteFromS3(file.s3Key); // `filePath` renamed to `s3Key`
        summary.deleted += 1;
      } catch (error) {
        summary.failed.push({
          id: file.id,
          url: file.s3Key,
          reason: error?.message || 'Failed to delete file from S3'
        });
      }
    }

    return summary;
  }

  async execute({ caseId, organizationId, deletedBy }) {
    const __eventsToPublish = [];

    const { filesToDelete, filesDbDeleted } = await this._unitOfWork.run(async (transaction) => {
      const caseItem = await this._caseRepo.findCaseById({ caseId, organizationId }, { transaction });
      if (!caseItem) throw new CaseNotFoundError();

      const filesToDelete = await this._caseFileRepo.findCaseFilesForDeletionByCaseId(
        { organizationId, caseId },
        { transaction }
      );

      await this._caseTreatmentRepo.nullifyAppointmentsCaseReference({ organizationId, caseId }, { transaction });
      await this._caseTreatmentRepo.deleteCaseTreatmentsByCaseId({ organizationId, caseId }, { transaction });
      await this._caseFileRepo.deleteAccessLogsByCaseId({ organizationId, caseId }, { transaction });
      const filesDbDeleted = await this._caseFileRepo.deleteCaseFilesByCaseId(
        { organizationId, caseId },
        { transaction }
      );

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'case_deleted',
          description: `Case "${caseItem.caseNumber}" deleted permanently`,
          entityType: 'case',
          entityId: caseId,
          userId: deletedBy
        },
        { transaction }
      );

      const deletedCount = await this._caseRepo.deleteCaseById({ caseId, organizationId }, { transaction });
      if (!deletedCount) throw new CaseNotFoundError();

      __eventsToPublish.push(
        CaseEvents.caseDeleted(caseId, organizationId, { deletedBy, caseNumber: caseItem.caseNumber })
      );

      return {
        filesToDelete: filesToDelete.map((file) => ({
          id: file.id,
          s3Key: file.s3Key // `filePath` renamed to `s3Key`
        })),
        filesDbDeleted
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    const s3Cleanup = await this.#cleanupFilesInS3(filesToDelete);

    return {
      summary: { caseId: Number(caseId), dbDeleted: true, filesDbDeleted },
      s3Cleanup
    };
  }
}
