import { NotFoundError, BadRequestError } from '../../../shared/errors/app.error.js';

export class SoapNoteNotFoundError extends NotFoundError {
  constructor() {
    super('SOAP note not found');
    this.code = 'SOAP_NOTE_NOT_FOUND';
  }
}

export class SoapTemplateNotFoundError extends NotFoundError {
  constructor(key) {
    super(`SOAP template "${key}" not found`);
    this.code = 'SOAP_TEMPLATE_NOT_FOUND';
  }
}

export class SoapNoteNotEditableError extends BadRequestError {
  constructor(message = 'SOAP note cannot be edited in its current status') {
    super(message);
    this.code = 'SOAP_NOTE_NOT_EDITABLE';
  }
}

export class SoapNoteAmendNotAllowedError extends BadRequestError {
  constructor() {
    super('Only finalized SOAP notes can be amended');
    this.code = 'SOAP_NOTE_AMEND_NOT_ALLOWED';
  }
}

export class SoapCaseNotFoundError extends NotFoundError {
  constructor() {
    super('Case not found');
    this.code = 'SOAP_CASE_NOT_FOUND';
  }
}
