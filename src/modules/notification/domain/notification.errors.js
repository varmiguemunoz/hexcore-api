import { NotFoundError, ValidationError } from '../../../shared/errors/app.error.js';

export class NotificationNotFoundError extends NotFoundError {
  constructor(message = 'Notification not found') {
    super(message);
    this.code = 'NOTIFICATION_NOT_FOUND';
  }
}

export class UserNotFoundError extends NotFoundError {
  constructor(message = 'User not found') {
    super(message);
    this.code = 'USER_NOT_FOUND';
  }
}

export class InvalidFCMTokenError extends ValidationError {
  constructor(message = 'FCM token is required and cannot be empty') {
    super(message);
    this.code = 'INVALID_FCM_TOKEN';
  }
}

export class NoFCMTokenError extends ValidationError {
  constructor(message = 'User does not have an FCM token registered. Please login and grant notification permission.') {
    super(message);
    this.code = 'NO_FCM_TOKEN';
  }
}
