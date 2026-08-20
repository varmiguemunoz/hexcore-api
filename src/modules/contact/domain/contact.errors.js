import { NotFoundError, ConflictError } from '../../../shared/errors/app.error.js';

export class ContactNotFoundError extends NotFoundError {
  constructor(message = 'Contact not found') {
    super(message);
    this.code = 'CONTACT_NOT_FOUND';
  }
}

export class ContactDuplicateError extends ConflictError {
  constructor(message = 'Contact with this email or phone already exists') {
    super(message);
    this.code = 'CONTACT_DUPLICATE';
  }
}
