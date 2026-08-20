import { NotFoundError, ConflictError, BadRequestError } from '../../../shared/errors/app.error.js';

export class ClinicNotFoundError extends NotFoundError {
  constructor(message = 'Clinic not found') {
    super(message);
    this.code = 'CLINIC_NOT_FOUND';
  }
}

export class ClinicEmailConflictError extends ConflictError {
  constructor(message = 'This email is already registered to another clinic.') {
    super(message);
    this.code = 'CLINIC_EMAIL_CONFLICT';
  }
}

export class ClinicContactConflictError extends ConflictError {
  constructor(message = 'Email or phone already exists in a clinic or partner.') {
    super(message);
    this.code = 'CLINIC_CONTACT_CONFLICT';
  }
}

export class InvalidMedicalPracticeAreaIdsError extends BadRequestError {
  constructor(ids) {
    const list = Array.isArray(ids) ? ids.join(', ') : String(ids);
    super(`Unknown medical practice area id(s): ${list}`);
    this.code = 'INVALID_MEDICAL_PRACTICE_AREA_IDS';
  }
}

export class InvalidClinicLocationTypeError extends BadRequestError {
  constructor(value) {
    super(`Invalid clinic location type: ${value}. Expected owned or affiliated.`);
    this.code = 'INVALID_CLINIC_LOCATION_TYPE';
  }
}
