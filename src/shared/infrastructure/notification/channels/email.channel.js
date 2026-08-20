export class EmailChannel {
  static channelName = 'email';

  constructor({ emailService }) {
    this._emailService = emailService;
  }

  async send(notifConfig, eventName) {
    // recipientEmail may be null for owner-only events — emailService handles the owner fallback.
    await this._emailService.send({
      to: notifConfig.recipientEmail ?? null,
      eventName,
      payload: notifConfig.templatePayload
    });
  }
}
