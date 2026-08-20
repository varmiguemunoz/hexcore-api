import twilio from 'twilio';
import { ENV } from '../config/env.js';
import { logger } from '../logging/logger.js';

const voiceLogger = logger.child({ module: 'twilio-voice-client' });

let _client = null;

function getClient() {
  if (!_client) {
    _client = twilio(ENV.TWILIO_ACCOUNT_SID, ENV.TWILIO_AUTH_TOKEN);
  }
  return _client;
}

export async function initiateCall({ to, from, statusCallbackUrl }) {
  if (!ENV.TWILIO_ACCOUNT_SID || !ENV.TWILIO_AUTH_TOKEN || !ENV.TWILIO_FROM_NUMBER) {
    voiceLogger.warn('Twilio credentials not configured — skipping call', { to });
    return null;
  }

  const call = await getClient().calls.create({
    to,
    from: from ?? ENV.TWILIO_FROM_NUMBER,
    twiml: '<Response><Say>Please hold while we connect your call.</Say><Pause length="30"/></Response>',
    statusCallback: statusCallbackUrl,
    statusCallbackMethod: 'POST',
    statusCallbackEvent: ['initiated', 'ringing', 'answered', 'completed']
  });

  voiceLogger.info('Call initiated', {
    operation: 'twilio.call',
    callSid: call.sid,
    to,
    status: call.status
  });

  return call;
}

export async function getCallStatus(callSid) {
  if (!ENV.TWILIO_ACCOUNT_SID || !ENV.TWILIO_AUTH_TOKEN) {
    return null;
  }

  const call = await getClient().calls(callSid).fetch();

  voiceLogger.info('Call status fetched', {
    operation: 'twilio.call.status',
    callSid,
    status: call.status
  });

  return call;
}
