import { NotificationNotFoundError } from '../../domain/dashboard.errors.js';

export class MarkNotificationReadCommand {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ notificationId, organizationId, userId }) {
    const notification = await this._repo.findNotification({ notificationId, organizationId, userId });
    if (!notification) throw new NotificationNotFoundError();
    await this._repo.markNotificationRead({ notificationId, organizationId, userId });
  }
}
