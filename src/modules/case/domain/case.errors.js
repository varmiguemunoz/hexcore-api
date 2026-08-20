import { NotFoundError, BadRequestError, ConflictError } from '../../../shared/errors/app.error.js';

export class CaseNotFoundError extends NotFoundError {
  constructor(message = 'Case not found') {
    super(message);
    this.code = 'CASE_NOT_FOUND';
  }
}

export class CaseAlreadyArchivedError extends BadRequestError {
  constructor() {
    super('Case is already archived');
    this.code = 'CASE_ALREADY_ARCHIVED';
  }
}

export class CaseNotArchivedError extends BadRequestError {
  constructor() {
    super('Case is not archived');
    this.code = 'CASE_NOT_ARCHIVED';
  }
}

export class CaseStatusTransitionNotAllowedError extends BadRequestError {
  constructor(status) {
    super(`Status transition to "${status}" is not allowed. Use archive endpoint instead.`);
    this.code = 'CASE_STATUS_TRANSITION_NOT_ALLOWED';
  }
}

export class CaseFinancialNotFoundError extends NotFoundError {
  constructor(caseId) {
    super(`Financial info for case ${caseId} not found`, 'CASE_FINANCIAL_NOT_FOUND');
  }
}

export class ActiveCaseDuplicateError extends ConflictError {
  constructor(message = 'An active case already exists for this email or phone') {
    super(message);
    this.code = 'ACTIVE_CASE_DUPLICATE';
  }
}

export class InvalidFinancialDataError extends BadRequestError {
  constructor(message) {
    super(message, 'INVALID_FINANCIAL_DATA');
  }
}
