export class InAppChannel {
  static channelName = 'inApp';

  constructor({ createNotificationCmd }) {
    this._createNotificationCmd = createNotificationCmd;
  }

  async send(notifConfig) {
    if (!notifConfig.organizationId) return;

    await this._createNotificationCmd.execute({
      organizationId: notifConfig.organizationId,
      type: notifConfig.type,
      title: notifConfig.title,
      message: notifConfig.body,
      entityType: notifConfig.entityType,
      entityId: notifConfig.entityId,
      actionUrl: notifConfig.actionUrl ?? null,
      createdBy: notifConfig.actorUserId ?? null,
      assignedTo: notifConfig.assignedTo ?? null
    });
  }
}
