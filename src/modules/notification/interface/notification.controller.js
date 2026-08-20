export class NotificationController {
  constructor({ getNotificationsCmd, markAsReadCmd, markAllAsReadCmd, registerFCMTokenCmd }) {
    this._getNotifications = getNotificationsCmd;
    this._markAsRead = markAsReadCmd;
    this._markAllAsRead = markAllAsReadCmd;
    this._registerFCMToken = registerFCMTokenCmd;

    for (const m of ['getNotifications', 'markAsRead', 'markAllAsRead', 'registerFCMToken'])
      this[m] = this[m].bind(this);
  }

  async getNotifications(request, reply) {
    const data = await this._getNotifications.execute({
      userId: request.redisData.userId,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10
    });
    return reply.code(200).send({ success: true, message: 'Notifications retrieved successfully', data });
  }

  async markAsRead(request, reply) {
    await this._markAsRead.execute({
      notificationId: request.params.notificationId,
      userId: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Notification marked as read successfully' });
  }

  async markAllAsRead(request, reply) {
    const data = await this._markAllAsRead.execute({ userId: request.redisData.userId });
    return reply.code(200).send({ success: true, message: 'All notifications marked as read successfully', data });
  }

  async registerFCMToken(request, reply) {
    await this._registerFCMToken.execute({ userId: request.redisData.userId, fcmToken: request.body.fcmToken });
    return reply.code(200).send({ success: true, message: 'FCM token registered successfully' });
  }
}
