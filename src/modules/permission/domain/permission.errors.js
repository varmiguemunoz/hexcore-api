import { NotFoundError, BadRequestError, ForbiddenError } from '../../../shared/errors/app.error.js';

export class RoleNotFoundError extends NotFoundError {
  constructor(message = 'Role not found for the selected organization') {
    super(message);
    this.code = 'ROLE_NOT_FOUND';
  }
}

export class PermissionNotFoundError extends BadRequestError {
  constructor(message = 'One or more permissions do not exist or are inactive') {
    super(message);
    this.code = 'PERMISSION_NOT_FOUND';
  }
}

export class NoOrganizationSelectedError extends BadRequestError {
  constructor() {
    super('No organization selected');
    this.code = 'NO_ORGANIZATION_SELECTED';
  }
}

export class UserNotInOrganizationError extends NotFoundError {
  constructor() {
    super('User not found in the organization');
    this.code = 'USER_NOT_IN_ORGANIZATION';
  }
}

export class CanonicalRolePermissionUpdateNotAllowedError extends ForbiddenError {
  constructor(message = 'Canonical role permissions are managed by policy and cannot be modified manually.') {
    super(message);
    this.code = 'CANONICAL_ROLE_PERMISSION_UPDATE_NOT_ALLOWED';
  }
}
