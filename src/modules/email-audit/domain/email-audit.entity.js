import {
  EmailAuditNotFoundError,
  InvalidEmailAuditStatusError,
  InvalidEmailAuditStatusTransitionError
} from './email-audit.errors.js';

const VALID_CREATE_STATUSES = new Set(['queued', 'sent', 'failed']);

const ALLOWED_TRANSITIONS = {
  queued: new Set(['sent', 'failed']),
  sent: new Set(['delivered', 'failed', 'temporary_failure']),
  temporary_failure: new Set(['delivered', 'failed']),
  delivered: new Set(),
  failed: new Set()
};

export class EmailAuditEntity {
  constructor(props = {}) {
    this.id = props.id;
    this.organizationId = props.organizationId;
    this.triggeredByUserId = props.triggeredByUserId ?? null;
    this.emailClass = props.emailClass;
    this.sourceType = props.sourceType;
    this.sourceId = props.sourceId ?? null;
    this.recipients = props.recipients ?? [];
    this.fromAddress = props.fromAddress;
    this.replyTo = props.replyTo ?? null;
    this.subject = props.subject ?? null;
    this.sourceTrackingId = props.sourceTrackingId ?? null;
    this.status = props.status;
    this.failureReason = props.failureReason ?? null;
    this.openedAt = props.openedAt ?? null;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static assertExists(emailAudit) {
    if (!emailAudit) throw new EmailAuditNotFoundError();
  }

  static assertValidCreateStatus(status) {
    if (!VALID_CREATE_STATUSES.has(status)) {
      throw new InvalidEmailAuditStatusError(status);
    }
  }

  static assertValidStatusTransition(from, to) {
    if (!ALLOWED_TRANSITIONS[from]?.has(to)) {
      throw new InvalidEmailAuditStatusTransitionError(from, to);
    }
  }
}
