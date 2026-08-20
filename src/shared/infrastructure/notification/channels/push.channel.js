export class PushChannel {
  static channelName = 'push';

  async send(_notifConfig, _eventName) {
    // TODO: Firebase FCM / APNS implementation
    // Required fields from notifConfig:
    //   notifConfig.title, notifConfig.body, notifConfig.actionUrl,
    //   notifConfig.organizationId, notifConfig.entityType, notifConfig.entityId
  }
}
