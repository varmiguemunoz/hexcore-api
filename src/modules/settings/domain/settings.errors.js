import { NotFoundError, BadRequestError, ConflictError, ForbiddenError } from '../../../shared/errors/app.error.js';

// ── Organization ──────────────────────────────────────────────────────────────

export class OrganizationNotFoundError extends NotFoundError {
  constructor(message = 'Organization not found') {
    super(message);
    this.code = 'ORGANIZATION_NOT_FOUND';
  }
}

// ── User Not Found ────────────────────────────────────────────────────────────

export class UserNotFoundInOrgError extends NotFoundError {
  constructor(message = 'User not found in organization') {
    super(message);
    this.code = 'USER_NOT_FOUND_IN_ORG';
  }
}

export class UserNotFoundError extends NotFoundError {
  constructor(message = 'User not found or password not set') {
    super(message);
    this.code = 'USER_NOT_FOUND';
  }
}

// ── Conflict ──────────────────────────────────────────────────────────────────

export class UserAlreadyExistsError extends ConflictError {
  constructor(message = 'This email is already registered as a team member') {
    super(message);
    this.code = 'USER_ALREADY_EXISTS';
  }
}

export class UserBelongsToAnotherOrgError extends ConflictError {
  constructor(message = 'This user already belongs to another organization and cannot be invited') {
    super(message);
    this.code = 'USER_BELONGS_TO_ANOTHER_ORG';
  }
}

// ── Bad Request ──────────────────────────────────────────────────────────────

export class NoOrganizationError extends BadRequestError {
  constructor() {
    super("You don't have an organization. Please register an organization first.");
    this.code = 'NO_ORGANIZATION';
  }
}

export class NoRolesExistError extends BadRequestError {
  constructor() {
    super('No roles exist for this organization. Please create a role first.');
    this.code = 'NO_ROLES_EXIST';
  }
}

export class SelfDeletionError extends BadRequestError {
  constructor() {
    super('You cannot delete your own account');
    this.code = 'SELF_DELETION';
  }
}

export class InvalidPasswordError extends BadRequestError {
  constructor(message = 'Current password is incorrect') {
    super(message);
    this.code = 'INVALID_PASSWORD';
  }
}

export class PasswordRequiredError extends BadRequestError {
  constructor() {
    super('Current password is required to update password');
    this.code = 'PASSWORD_REQUIRED';
  }
}

export class UserNotPendingError extends BadRequestError {
  constructor() {
    super('User is not in pending status');
    this.code = 'USER_NOT_PENDING';
  }
}

export class CognitoOperationError extends BadRequestError {
  constructor(message = 'Cognito operation failed') {
    super(message);
    this.code = 'COGNITO_OPERATION_FAILED';
  }
}

// ── Forbidden ─────────────────────────────────────────────────────────────────

export class AdminRequiredError extends ForbiddenError {
  constructor(message = 'Only administrators can perform this action.') {
    super(message);
    this.code = 'ADMIN_REQUIRED';
  }
}
