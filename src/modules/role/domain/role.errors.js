import { NotFoundError, ConflictError, ForbiddenError } from '../../../shared/errors/app.error.js';

export class RoleNotFoundError extends NotFoundError {
  constructor(message = 'Role not found') {
    super(message);
    this.code = 'ROLE_NOT_FOUND';
  }
}

export class RoleAlreadyExistsError extends ConflictError {
  constructor(message = 'A role with this name already exists in the organization') {
    super(message);
    this.code = 'ROLE_ALREADY_EXISTS';
  }
}

export class OwnerRoleDeletionError extends ForbiddenError {
  constructor() {
    super('The Owner role cannot be deleted');
    this.code = 'OWNER_ROLE_DELETION';
  }
}

export class UserNotFoundError extends NotFoundError {
  constructor(message = 'User not found') {
    super(message);
    this.code = 'USER_NOT_FOUND';
  }
}

export class OwnerAssignmentNotAllowedError extends ForbiddenError {
  constructor(message = 'Only owners can assign the owner role.') {
    super(message);
    this.code = 'OWNER_ASSIGNMENT_NOT_ALLOWED';
  }
}

export class LastOwnerProtectionError extends ForbiddenError {
  constructor(message = 'Cannot remove or change the last owner in the organization.') {
    super(message);
    this.code = 'LAST_OWNER_PROTECTION';
  }
}

export class CanonicalRoleImmutableError extends ForbiddenError {
  constructor(message = 'Canonical RBAC roles are immutable.') {
    super(message);
    this.code = 'CANONICAL_ROLE_IMMUTABLE';
  }
}
