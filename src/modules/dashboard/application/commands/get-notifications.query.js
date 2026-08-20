const serializeNotificationDelivery = (delivery) => ({
  ...delivery,
  id: delivery.id?.toString(),
  notificationId: delivery.notificationId?.toString(),
  notification: delivery.notification
    ? {
        ...delivery.notification,
        id: delivery.notification.id?.toString()
      }
    : null
});

export class GetNotificationsQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, userId, limit, unreadOnly }) {
    const notifications = await this._repo.findNotifications({ organizationId, userId, limit, unreadOnly });
    return notifications.map(serializeNotificationDelivery);
  }
}
