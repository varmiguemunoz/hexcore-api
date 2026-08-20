import { NotFoundError, ConflictError, BadRequestError } from '../../../shared/errors/app.error.js';

export class PartnerNotFoundError extends NotFoundError {
  constructor(message = 'Partner not found') {
    super(message);
    this.code = 'PARTNER_NOT_FOUND';
  }
}

export class PartnerAlreadyExistsError extends ConflictError {
  constructor(message = 'This organization is already registered as a partner.') {
    super(message);
    this.code = 'PARTNER_ALREADY_EXISTS';
  }
}

export class PartnerContactConflictError extends ConflictError {
  constructor(message = 'Email or phone already exists in an active partner or clinic.') {
    super(message);
    this.code = 'PARTNER_CONTACT_CONFLICT';
  }
}

export class PartnerOrganizationUpdateError extends BadRequestError {
  constructor(message = 'Invalid organization data provided') {
    super(message);
    this.code = 'PARTNER_ORGANIZATION_UPDATE_ERROR';
  }
}

export class PartnerDeleteBlockedError extends BadRequestError {
  constructor(message = 'Partner cannot be deleted because it is referenced by other records') {
    super(message);
    this.code = 'PARTNER_DELETE_BLOCKED';
  }
}

export class PartnerInvalidPracticeAreasError extends BadRequestError {
  constructor(message = 'Practice areas are only allowed for law_firm partners.') {
    super(message);
    this.code = 'PARTNER_INVALID_PRACTICE_AREAS';
  }
}

export class PartnerContactValidationError extends BadRequestError {
  constructor(message = 'Invalid partner contact payload.') {
    super(message);
    this.code = 'PARTNER_CONTACT_VALIDATION_ERROR';
  }
}
