import { NotFoundError, BadRequestError } from '../../../shared/errors/app.error.js';

export class EmailAuditNotFoundError extends NotFoundError {
  constructor(message = 'Email audit record not found') {
    super(message);
    this.code = 'EMAIL_AUDIT_NOT_FOUND';
  }
}

export class InvalidEmailAuditStatusError extends BadRequestError {
  constructor(status) {
    super(`Invalid email audit status: '${status}'`);
    this.code = 'INVALID_EMAIL_AUDIT_STATUS';
  }
}

export class InvalidEmailAuditStatusTransitionError extends BadRequestError {
  constructor(from, to) {
    super(`Invalid email audit status transition from '${from}' to '${to}'`);
    this.code = 'INVALID_EMAIL_AUDIT_STATUS_TRANSITION';
  }
}
