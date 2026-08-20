export class GetNotificationsQuery {
  constructor({ notificationRepo }) {
    this._repo = notificationRepo;
  }

  async execute({ userId, page = 1, limit = 10 }) {
    const { count, rows: deliveries } = await this._repo.findNotifications({ userId, page, limit });

    return {
      data: deliveries.map((delivery) => ({
        id: Number(delivery.id),
        notificationId: Number(delivery.notificationId),
        type: delivery.notification?.type ?? null,
        title: delivery.notification?.title ?? null,
        body: delivery.notification?.body ?? null,
        entityType: delivery.notification?.entityType ?? null,
        entityId: delivery.notification?.entityId ?? null,
        actionUrl: delivery.notification?.actionUrl ?? null,
        read: delivery.readAt !== null,
        readAt: delivery.readAt ?? null,
        deliveryStatus: delivery.deliveryStatus,
        createdAt: delivery.createdAt
      })),
      pagination: { total: count, page, limit, totalPages: Math.ceil(count / limit) }
    };
  }
}
