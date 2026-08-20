import twilio from 'twilio';
import { ENV } from '../config/env.js';
import { logger } from '../logging/logger.js';

const twilioLogger = logger.child({ module: 'twilio-client' });

let _client = null;

function getClient() {
  if (!_client) {
    _client = twilio(ENV.TWILIO_ACCOUNT_SID, ENV.TWILIO_AUTH_TOKEN);
  }
  return _client;
}

export async function sendSms({ to, body, from, messagingServiceSid, statusCallback }) {
  if (!ENV.TWILIO_ACCOUNT_SID || !ENV.TWILIO_AUTH_TOKEN) {
    twilioLogger.warn('Twilio credentials not configured — skipping send', { to });
    return;
  }

  if (!messagingServiceSid && !from) {
    throw new Error('Cannot send SMS: a messagingServiceSid or an explicit from number is required (no global fallback)');
  }

  const params = messagingServiceSid
    ? { to, body, messagingServiceSid }
    : { to, body, from };
  if (statusCallback) params.statusCallback = statusCallback;

  const message = await getClient().messages.create(params);

  twilioLogger.info('SMS sent', {
    operation: 'twilio.send',
    sid: message.sid,
    to,
    status: message.status
  });

  return message;
}

export async function sendMms({ to, body, mediaUrls = [], from, messagingServiceSid, statusCallback }) {
  if (!ENV.TWILIO_ACCOUNT_SID || !ENV.TWILIO_AUTH_TOKEN) {
    twilioLogger.warn('Twilio credentials not configured — skipping MMS send', { to });
    return;
  }

  if (!messagingServiceSid && !from) {
    throw new Error('Cannot send MMS: a messagingServiceSid or an explicit from number is required (no global fallback)');
  }

  const params = messagingServiceSid
    ? { to, body: body ?? '', mediaUrl: mediaUrls, messagingServiceSid }
    : { to, body: body ?? '', mediaUrl: mediaUrls, from };
  if (statusCallback) params.statusCallback = statusCallback;

  const message = await getClient().messages.create(params);

  twilioLogger.info('MMS sent', {
    operation: 'twilio.send-mms',
    sid: message.sid,
    to,
    mediaCount: mediaUrls.length,
    status: message.status
  });

  return message;
}
