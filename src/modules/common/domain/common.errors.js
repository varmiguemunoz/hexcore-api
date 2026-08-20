import { NotFoundError, BadRequestError } from '../../../shared/errors/app.error.js';

export class FileNotFoundError extends NotFoundError {
  constructor(message = 'File not found') {
    super(message);
    this.code = 'FILE_NOT_FOUND';
  }
}

export class FileDeleteFailedError extends BadRequestError {
  constructor(message = 'Failed to delete file') {
    super(message);
    this.code = 'FILE_DELETE_FAILED';
  }
}

export class NoFileProvidedError extends BadRequestError {
  constructor(message = 'No file provided') {
    super(message);
    this.code = 'NO_FILE_PROVIDED';
  }
}

export class InvalidFileTypeError extends BadRequestError {
  constructor(message = 'Unsupported file type') {
    super(message);
    this.code = 'INVALID_FILE_TYPE';
  }
}

export class InvalidEmailFormatError extends BadRequestError {
  constructor(message = 'Invalid email format') {
    super(message);
    this.code = 'INVALID_EMAIL_FORMAT';
  }
}

export class InvalidPhoneFormatError extends BadRequestError {
  constructor(message = 'Invalid phone format') {
    super(message);
    this.code = 'INVALID_PHONE_FORMAT';
  }
}

export class InvalidS3UrlError extends BadRequestError {
  constructor(message = 'Invalid S3 URL') {
    super(message);
    this.code = 'INVALID_S3_URL';
  }
}
