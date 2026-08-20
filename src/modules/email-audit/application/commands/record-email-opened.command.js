import { EmailAuditEntity } from '../../domain/email-audit.entity.js';

export class RecordEmailOpenedCommand {
  constructor({ emailAuditRepo, unitOfWork }) {
    this._repo = emailAuditRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ sourceTrackingId, openedAt }) {
    return this._unitOfWork.run(async (transaction) => {
      const emailAudit = await this._repo.findByTrackingId(sourceTrackingId, { transaction });
      EmailAuditEntity.assertExists(emailAudit);

      if (emailAudit.openedAt) {
        return emailAudit;
      }

      return this._repo.recordOpened(emailAudit.id, openedAt, { transaction });
    });
  }
}
