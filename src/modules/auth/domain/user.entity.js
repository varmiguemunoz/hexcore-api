import {
  UserInactiveError,
  UserNotFoundError,
  UserNotVerifiedError,
  UserAlreadyVerifiedError,
  InvalidCredentialsError,
  InvalidInviteTokenError,
  UserAlreadyExistsError,
  SessionExpiredError,
  MfaChallengeRequiredError,
  MfaEnrollmentRequiredError
} from './auth.errors.js';

const USER_STATUS = Object.freeze({
  PENDING: 'pending',
  ACTIVE: 'active',
  DISABLED: 'disabled',
  LOCKED: 'locked'
});

export class UserEntity {
  constructor(props) {
    this.id = props.id;
    this.cognitoUserId = props.cognitoUserId ?? null;
    this.firstName = props.firstName;
    this.lastName = props.lastName;
    this.email = props.email;
    this.phone = props.phone ?? null;
    this.title = props.title ?? null;
    this.avatarS3Key = props.avatarS3Key ?? null;
    this.timezone = props.timezone ?? 'America/New_York';
    this.locale = props.locale ?? 'en-US';
    this.status = props.status ?? USER_STATUS.PENDING;
    this.mfaEnrolled = props.mfaEnrolled ?? false;
    this.mfaSecret = props.mfaSecret ?? null;
    this.mfaEnrolledAt = props.mfaEnrolledAt ?? null;
    this.mfaMethod = props.mfaMethod ?? 'totp';
    this.lastSeenAt = props.lastSeenAt ?? null;
    this.createdAt = props.createdAt ?? null;
  }

  get fullName() {
    return `${this.firstName} ${this.lastName}`.trim();
  }

  get isActive() {
    return this.status === USER_STATUS.ACTIVE;
  }

  static assertExists(user) {
    if (!user) throw new UserNotFoundError();
  }

  static assertDuplicate(user) {
    if (user) throw new UserAlreadyExistsError(user.email);
  }

  static assertNotVerified(user) {
    if (!user.isActive) throw new UserNotVerifiedError();
  }

  static assertAlreadyVerified(user) {
    if (user.isActive) throw new UserAlreadyVerifiedError();
  }

  static assertInvalidCredentials(message) {
    throw new InvalidCredentialsError(message ?? 'Invalid credentials');
  }

  static assertSessionExpired(session) {
    if (!session) throw new SessionExpiredError();
  }

  assertCanLogin() {
    const statusMessages = {
      [USER_STATUS.DISABLED]: 'Your account has been disabled. Please contact your administrator.',
      [USER_STATUS.LOCKED]: 'Your account has been locked. Please contact your administrator.',
      [USER_STATUS.PENDING]: 'Your account is pending activation. Please check your email.'
    };

    if (this.status !== USER_STATUS.ACTIVE) {
      throw new UserInactiveError(statusMessages[this.status] ?? 'Your account is not active.');
    }
  }

  assertCanAcceptInvite() {
    if (this.status === USER_STATUS.DISABLED || this.status === USER_STATUS.LOCKED) {
      throw new UserInactiveError();
    }
    if (this.status !== USER_STATUS.PENDING) {
      throw new InvalidInviteTokenError();
    }
  }

  assertMfaChallengeRequired() {
    if (this.mfaEnrolled) throw new MfaChallengeRequiredError();
  }

  assertMfaEnrollmentRequired({ mfaGracePeriodDays = 10, mfaRequiredSince = null } = {}) {
    if (this.mfaEnrolled) return null;

    const gracePeriodStart =
      mfaRequiredSince && this.createdAt
        ? new Date(Math.max(new Date(this.createdAt).getTime(), new Date(mfaRequiredSince).getTime()))
        : new Date(this.createdAt ?? Date.now());

    const gracePeriodMs = mfaGracePeriodDays * 24 * 60 * 60 * 1000;
    const gracePeriodEnd = new Date(gracePeriodStart.getTime() + gracePeriodMs);
    const now = Date.now();

    if (now <= gracePeriodEnd.getTime()) {
      const msRemaining = gracePeriodEnd.getTime() - now;
      const daysRemaining = Math.ceil(msRemaining / (24 * 60 * 60 * 1000));
      return { withinGrace: true, daysRemaining };
    }

    throw new MfaEnrollmentRequiredError();
  }

  verify() {
    this.status = USER_STATUS.ACTIVE;
  }

  recordLogin() {
    this.lastSeenAt = new Date();
  }

  toPublicProfile() {
    return {
      id: this.id,
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      phone: this.phone,
      title: this.title,
      avatarS3Key: this.avatarS3Key,
      status: this.status,
      timezone: this.timezone,
      locale: this.locale,
      mfaEnrolled: this.mfaEnrolled,
      mfaMethod: this.mfaMethod
    };
  }
}
