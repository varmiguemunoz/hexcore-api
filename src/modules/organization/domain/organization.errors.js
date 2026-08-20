import { NotFoundError, ForbiddenError } from '../../../shared/errors/app.error.js';

export class OrganizationNotFoundError extends NotFoundError {
  constructor(message = 'Organization not found') {
    super(message);
    this.code = 'ORGANIZATION_NOT_FOUND';
  }
}

export class OrganizationPermissionDeniedError extends ForbiddenError {
  constructor(message = "You don't have permission to perform this action on the organization") {
    super(message);
    this.code = 'ORGANIZATION_PERMISSION_DENIED';
  }
}
