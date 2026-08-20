import { EmailAuditEntity } from '../../domain/email-audit.entity.js';

export class RecordOrderEmailCommand {
  constructor({ emailAuditRepo, unitOfWork }) {
    this._repo = emailAuditRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({
    organizationId,
    triggeredByUserId = null,
    sourceType,
    sourceId = null,
    recipients,
    fromAddress,
    replyTo = null,
    subject = null,
    sourceTrackingId = null,
    status,
    failureReason = null
  }) {
    EmailAuditEntity.assertValidCreateStatus(status);

    return this._unitOfWork.run(async (transaction) => {
      return this._repo.create(
        {
          organizationId,
          triggeredByUserId,
          emailClass: 'order',
          sourceType,
          sourceId,
          recipients,
          fromAddress,
          replyTo,
          subject,
          sourceTrackingId,
          status,
          failureReason
        },
        { transaction }
      );
    });
  }
}
