import { UserInactiveError } from './user.errors.js';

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
    this.lastSeenAt = props.lastSeenAt ?? null;
  }

  get fullName() {
    return `${this.firstName} ${this.lastName}`.trim();
  }

  get isActive() {
    return this.status === USER_STATUS.ACTIVE;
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

  verify() {
    this.status = USER_STATUS.ACTIVE;
  }

  recordLogin() {
    this.lastSeenAt = new Date();
  }

  setProfileImgUrl(s3Key) {
    this.avatarS3Key = s3Key;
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
      mfaEnrolled: this.mfaEnrolled
    };
  }
}
