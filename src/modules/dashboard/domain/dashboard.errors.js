import { NotFoundError } from '../../../shared/errors/app.error.js';

export class NotificationNotFoundError extends NotFoundError {
  constructor(message = 'Notification not found') {
    super(message);
    this.code = 'NOTIFICATION_NOT_FOUND';
  }
}
