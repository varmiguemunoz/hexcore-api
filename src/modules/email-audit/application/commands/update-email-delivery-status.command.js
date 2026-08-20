import { EmailAuditEntity } from '../../domain/email-audit.entity.js';

export class UpdateEmailDeliveryStatusCommand {
  constructor({ emailAuditRepo, unitOfWork }) {
    this._repo = emailAuditRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ sourceTrackingId, status }) {
    return this._unitOfWork.run(async (transaction) => {
      const emailAudit = await this._repo.findByTrackingId(sourceTrackingId, { transaction });
      EmailAuditEntity.assertExists(emailAudit);

      if (emailAudit.status === status) {
        return emailAudit;
      }

      EmailAuditEntity.assertValidStatusTransition(emailAudit.status, status);

      return this._repo.updateStatus(emailAudit.id, status, { transaction });
    });
  }
}
