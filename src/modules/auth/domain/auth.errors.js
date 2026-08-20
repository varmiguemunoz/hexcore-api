import { AppError, ConflictError, UnauthorizedError } from '../../../shared/errors/app.error.js';

export class UserAlreadyExistsError extends ConflictError {
  constructor(email) {
    super(`Email '${email}' already exists.`);
    this.code = 'USER_ALREADY_EXISTS';
  }
}

export class CognitoSignUpFailedError extends AppError {
  constructor(message = 'Cognito sign up failed.') {
    super(message, 'COGNITO_SIGNUP_FAILED', 400);
  }
}

export class EmailNotSentError extends AppError {
  constructor(message = 'Email not sent.') {
    super(message, 'EMAIL_NOT_SENT', 400);
  }
}

export class SessionExpiredError extends UnauthorizedError {
  constructor() {
    super('Session has expired. Please login again.');
    this.code = 'SESSION_EXPIRED';
  }
}

export class UserNotFoundError extends UnauthorizedError {
  constructor() {
    super('No account found with this email.');
    this.code = 'USER_NOT_FOUND';
  }
}

export class InvalidCredentialsError extends UnauthorizedError {
  constructor() {
    super('Invalid email or password.');
    this.code = 'INVALID_CREDENTIALS';
  }
}

export class UserInactiveError extends UnauthorizedError {
  constructor(message = 'Your account is inactive. Please contact your administrator.') {
    super(message);
    this.code = 'USER_INACTIVE';
  }
}

export class UserNotVerifiedError extends UnauthorizedError {
  constructor() {
    super('Your account email is not verified.');
    this.code = 'USER_NOT_VERIFIED';
  }
}

export class InvalidInviteTokenError extends AppError {
  constructor() {
    super('Invitation token is invalid or has expired.', 'INVALID_INVITE_TOKEN', 400);
  }
}

export class InvalidResetTokenError extends AppError {
  constructor() {
    super('Password reset token is invalid or has expired.', 'INVALID_RESET_TOKEN', 400);
  }
}

export class InvalidOtpError extends AppError {
  constructor() {
    super('OTP is invalid or has expired.', 'INVALID_OTP', 400);
  }
}

export class ResetTokenDeprecatedError extends AppError {
  constructor() {
    super('Reset token flow deprecated. Use verificationCode from email.', 'RESET_TOKEN_DEPRECATED', 410);
  }
}

export class UserAlreadyRegisteredError extends ConflictError {
  constructor() {
    super('This email is already registered. Please log in instead.');
    this.code = 'USER_ALREADY_REGISTERED';
  }
}

export class UserAlreadyVerifiedError extends ConflictError {
  constructor() {
    super('User is already verified.');
    this.code = 'USER_ALREADY_VERIFIED';
  }
}

export class CognitoChangePasswordFailedError extends AppError {
  constructor(message = 'Cognito change password failed.') {
    super(message, 'COGNITO_CHANGE_PASSWORD_FAILED', 400);
  }
}

export class MfaChallengeRequiredError extends AppError {
  constructor() {
    super('MFA verification required. Please enter your authenticator code.', 'MFA_CHALLENGE_REQUIRED', 403);
  }
}

export class MfaEnrollmentRequiredError extends AppError {
  constructor() {
    super('MFA enrollment required. Please set up your authenticator app.', 'MFA_ENROLLMENT_REQUIRED', 403);
  }
}

export class InvalidMfaTempTokenError extends UnauthorizedError {
  constructor() {
    super('MFA session has expired or is invalid. Please log in again.');
    this.code = 'INVALID_MFA_TOKEN';
  }
}

export class MfaInvalidOtpError extends AppError {
  constructor() {
    super('Invalid or expired OTP code.', 'MFA_INVALID_OTP', 400);
  }
}

export class MfaAlreadyEnrolledError extends AppError {
  constructor() {
    super('MFA is already enrolled for this account.', 'MFA_ALREADY_ENROLLED', 409);
  }
}

export class CognitoAuthChallengeError extends AppError {
  constructor(challengeName) {
    super(`Additional authentication challenge required: ${challengeName ?? 'UNKNOWN'}`, 'COGNITO_AUTH_CHALLENGE', 401);
  }
}

export class CognitoConfigError extends AppError {
  constructor(message) {
    super(message, 'COGNITO_CONFIG_ERROR', 500);
  }
}
