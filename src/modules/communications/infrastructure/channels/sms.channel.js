import { sendSms, sendMms } from '../../../../shared/infrastructure/sms/twilio.client.js';

export class SmsChannel {
  async send({ to, body, attachments = [], messagingServiceSid, statusCallback }) {
    if (attachments.length > 0) {
      return sendMms({
        to,
        body,
        mediaUrls: attachments.map((a) => a.url),
        messagingServiceSid,
        statusCallback
      });
    }
    return sendSms({ to, body, messagingServiceSid, statusCallback });
  }
}
