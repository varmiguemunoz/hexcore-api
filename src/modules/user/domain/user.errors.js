import { AppError, ConflictError, UnauthorizedError, NotFoundError } from '../../../shared/errors/app.error.js';

export class UserAlreadyVerifiedError extends ConflictError {
  constructor() {
    super('User is already verified.');
    this.code = 'USER_ALREADY_VERIFIED';
  }
}

export class UserNotFoundError extends NotFoundError {
  constructor() {
    super('No account found with this email.');
    this.code = 'USER_NOT_FOUND';
  }
}

export class UserInactiveError extends UnauthorizedError {
  constructor(message = 'Your account is inactive. Please contact your administrator.') {
    super(message);
    this.code = 'USER_INACTIVE';
  }
}

export class InvalidOtpError extends AppError {
  constructor() {
    super('OTP is invalid or has expired', 'INVALID_OTP', 400);
  }
}
