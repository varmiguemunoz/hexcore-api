import { smsTemplates } from './templates/index.js';
import { logger } from '../logging/logger.js';

const SMS_EVENTS = new Set([
  'appointment.created',
  'appointment.rescheduled',
  'appointment.cancelled',
  'lead.created',
  'lead.converted',
  'walkin.checked_in',
  'walkin.called'
]);

const smsServiceLogger = logger.child({ module: 'sms-service' });

class SmsService {
  constructor({ smsQueue, canSendSms, getDndStatus }) {
    this._smsQueue = smsQueue;
    this._canSendSms = canSendSms ?? null;
    this._getDndStatus = getDndStatus ?? null;
  }

  registerOn(eventBus) {
    for (const eventName of SMS_EVENTS) {
      eventBus.subscribe(eventName, (payload) => this.#handleEvent(eventName, payload));
    }
    smsServiceLogger.info(`[SmsService] Subscribed to ${SMS_EVENTS.size} events`);
  }

  async send({ to, eventName, payload }) {
    if (!to) return;

    const templateFn = smsTemplates[eventName];

    if (!templateFn) {
      smsServiceLogger.warn(`[SmsService] No template found for event: ${eventName}`);
      return;
    }

    const { body } = templateFn(payload);

    if (!this._canSendSms) {
      smsServiceLogger.warn(`[SmsService] Skipping SMS for ${eventName} — A2P gate not configured`);
      return;
    }

    if (!payload?.organizationId) {
      smsServiceLogger.warn(`[SmsService] Skipping SMS for ${eventName} — payload has no organizationId`);
      return;
    }

    const gate = await this._canSendSms(payload.organizationId);
    if (!gate?.ok) {
      smsServiceLogger.info(`[SmsService] Skipping SMS for ${eventName} — A2P gate rejected`, {
        organizationId: payload.organizationId,
        reason: gate?.reason ?? 'unknown'
      });
      return;
    }

    const { messagingServiceSid } = gate;

    if (this._getDndStatus) {
      try {
        const isDnd = await this._getDndStatus(payload.organizationId, to);
        if (isDnd) {
          smsServiceLogger.info(`[SmsService] Skipping SMS for ${eventName} — contact has opted out (dndSms)`, { to });
          return;
        }
      } catch (err) {
        smsServiceLogger.warn(`[SmsService] Could not check DND status for ${to}`, { error: err.message });
      }
    }

    await this._smsQueue.add({ to, body, messagingServiceSid }).catch((err) => {
      smsServiceLogger.error(`[SmsService] Failed to enqueue SMS for ${eventName}`, { error: err.message });
    });
  }

  async #handleEvent(eventName, payload) {
    if (!payload?.recipientPhone) return;
    await this.send({ to: payload.recipientPhone, eventName, payload });
  }
}

export function createSmsService({ smsQueue, canSendSms, getDndStatus }) {
  return new SmsService({ smsQueue, canSendSms, getDndStatus });
}
