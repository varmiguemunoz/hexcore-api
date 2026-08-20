import { NotificationNotFoundError } from '../../domain/notification.errors.js';

export class MarkAsReadCommand {
  constructor({ notificationRepo }) {
    this._repo = notificationRepo;
  }

  async execute({ notificationId, userId }) {
    const affected = await this._repo.markAsRead(notificationId, userId);
    if (!affected) throw new NotificationNotFoundError('Notification not found or already marked as read');
  }
}
