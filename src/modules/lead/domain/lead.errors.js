import { NotFoundError, ConflictError, BadRequestError, ValidationError } from '../../../shared/errors/app.error.js';

export class LeadNotFoundError extends NotFoundError {
  constructor(message = 'Lead not found') {
    super(message);
    this.code = 'LEAD_NOT_FOUND';
  }
}

export class LeadStatusNotFoundError extends NotFoundError {
  constructor(message = 'Lead Status Not found') {
    super(message);
    this.code = 'STATUS_NOT_FOUND';
  }
}

export class LeadAlreadyConvertedError extends ConflictError {
  constructor(message = 'Lead is already converted') {
    super(message);
    this.code = 'LEAD_ALREADY_CONVERTED';
  }
}

export class ActiveLeadDuplicateError extends ConflictError {
  constructor(message = 'An active lead already exists for this email or phone') {
    super(message);
    this.code = 'ACTIVE_LEAD_DUPLICATE';
  }
}

export class CaseNumberGenerationError extends ConflictError {
  constructor(message = 'Failed to generate unique case number after multiple attempts. Please try again.') {
    super(message);
    this.code = 'CASE_NUMBER_GENERATION_FAILED';
  }
}

export class InvalidAssignedAttorneyError extends BadRequestError {
  constructor(message = 'Assigned attorney is invalid for this organization') {
    super(message);
    this.code = 'INVALID_ASSIGNED_ATTORNEY';
  }
}

export class InvalidReferralContactError extends ValidationError {
  constructor(message = 'is invalid for this organization') {
    super([{ field: 'referralContactId', message }], `Validation failed: referralContactId ${message}`);
  }
}

export class InvalidAssignedUserError extends ValidationError {
  constructor(message = 'must be an active team member who has accepted the organization invite') {
    super([{ field: 'assignedTo', message }], `Validation failed: assignedTo ${message}`);
  }
}
