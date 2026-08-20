export class SmsChannel {
  static channelName = 'sms';

  constructor({ smsService }) {
    this._smsService = smsService;
  }

  async send(notifConfig, eventName) {
    if (!notifConfig.recipientPhone) return;

    await this._smsService.send({
      to: notifConfig.recipientPhone,
      eventName,
      payload: notifConfig.templatePayload
    });
  }
}
