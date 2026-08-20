import { getPrismaClient } from './notification-repository.helpers.js';

export class NotificationRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  // ── NOTIFICATION ─────────────────────────────────────────────────────

  async createNotification(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);

    const notification = await prisma.notification.create({
      data: {
        organizationId: data.organizationId,
        type: data.type,
        title: data.title ?? 'Notification',
        body: data.message ?? data.body ?? '',
        entityType: data.entityType ?? null,
        entityId: data.entityId ?? null,
        actorUserId: data.senderId ?? data.actorUserId ?? null,
        actionUrl: data.actionUrl ?? null,
        metadata: data.metadata ?? null
      }
    });

    if (data.userId) {
      await prisma.notificationDelivery.create({
        data: {
          organizationId: data.organizationId,
          notificationId: notification.id,
          userId: data.userId,
          channel: 'in_app',
          deliveryStatus: 'pending'
        }
      });
    }

    return notification;
  }

  async findNotifications({ userId, page = 1, limit = 10 }) {
    const offset = (page - 1) * limit;
    const [count, rows] = await Promise.all([
      this._prisma.notificationDelivery.count({ where: { userId } }),
      this._prisma.notificationDelivery.findMany({
        where: { userId },
        include: { notification: true },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset
      })
    ]);
    return { count, rows };
  }

  async markAsRead(notificationId, userId) {
    const result = await this._prisma.notificationDelivery.updateMany({
      where: { notificationId: BigInt(notificationId), userId, readAt: null },
      data: { readAt: new Date(), deliveryStatus: 'read' }
    });
    return result.count;
  }

  async markAllAsRead(userId) {
    const result = await this._prisma.notificationDelivery.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date(), deliveryStatus: 'read' }
    });
    return result.count;
  }

  async updateNotificationPushStatus(notificationId) {
    void notificationId;
    return { count: 0 };
  }

  // ── USER / ADMIN ──────────────────────────────────────────────────────

  async findAdminUsers({ organizationId } = {}, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);

    if (!organizationId) return [];

    const orgUsers = await prisma.organizationUser.findMany({
      where: {
        organizationId,
        inviteStatus: 'accepted',
        role: { name: { in: ['owner', 'admin'] } }
      },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } }
    });

    return orgUsers.map((ou) => ou.user).filter(Boolean);
  }

  async findUserById(userId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.user.findFirst({ where: { id: userId } });
  }

  async findUserRole(userId) {
    const orgUser = await this._prisma.organizationUser.findFirst({
      where: { userId, inviteStatus: 'accepted' },
      orderBy: { id: 'asc' },
      include: { role: { select: { name: true } } }
    });
    return orgUser ? { role: orgUser.role?.name ?? null } : null;
  }

  async updateUserFCMToken(userId, fcmToken) {
    void userId;
    void fcmToken;
    return null;
  }

  async clearUserFCMToken(userId) {
    void userId;
    return null;
  }
}
