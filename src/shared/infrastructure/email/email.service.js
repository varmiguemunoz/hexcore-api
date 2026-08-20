import { sendNotificationEmail } from './paubox/paubox.client.js';
import { emailTemplates, emailOwnerTemplates } from './templates/index.js';
import { logger } from '../logging/logger.js';
import { ENV } from '../config/env.js';

const SOURCE_TYPE_BY_EVENT = {
  'case.created': 'case',
  'case.statusChanged': 'case',
  'appointment.created': 'appointment',
  'appointment.rescheduled': 'appointment',
  'appointment.cancelled': 'appointment',
  'order.created': 'order'
};

const SOURCE_ID_FIELD_BY_EVENT = {
  'case.created': 'caseId',
  'case.statusChanged': 'caseId',
  'appointment.created': 'appointmentId',
  'appointment.rescheduled': 'appointmentId',
  'appointment.cancelled': 'appointmentId',
  'order.created': 'id'
};

const TRIGGERED_BY_FIELD_BY_EVENT = {
  'case.created': 'createdBy',
  'case.statusChanged': 'updatedBy',
  'appointment.created': 'createdBy',
  'appointment.rescheduled': 'updatedBy',
  'appointment.cancelled': 'cancelledBy',
  'order.created': 'createdBy'
};

const OWNER_EVENTS = new Set([
  // Scheduling — patient + owner
  'appointment.created',
  'appointment.rescheduled',
  'appointment.cancelled',
  // Case — owner only
  'case.created',
  'case.archived',
  'case.deleted',
  // Clinic — owner only
  'clinic.created',
  'clinic.updated',
  'clinic.deleted',
  // Lead — owner only
  'lead.deleted',
  'lead.converted',
  // Organization — owner only
  'organization.updated',
  'organization.deleted',
  // Partner — owner only
  'partner.created',
  'partner.updated',
  'partner.deleted'
]);

const emailServiceLogger = logger.child({ module: 'email-service' });

class EmailService {
  constructor() {
    this._enabled = true;
    this._recordNotificationEmailCmd = null;
    this._getOrgOwnerEmailQuery = null;
  }

  configure({ recordNotificationEmailCmd, getOrgOwnerEmailQuery }) {
    this._recordNotificationEmailCmd = recordNotificationEmailCmd;
    this._getOrgOwnerEmailQuery = getOrgOwnerEmailQuery;
  }

  async send({ to, eventName, payload }) {
    if (!this._enabled) return;

    const organizationId = payload?.organizationId ?? null;

    if (!organizationId) {
      emailServiceLogger.warn(`[EmailService] Missing organizationId for event ${eventName} — skipping`);
      return;
    }

    // System notification emails use a fixed sender
    const from = `${ENV.PAUBOX_NOTIFICATIONS_SENDER_NAME} <noreply@${ENV.PAUBOX_NOTIFICATIONS_DOMAIN}>`;
    const replyTo = null;

    const sourceType = SOURCE_TYPE_BY_EVENT[eventName] ?? null;
    const sourceIdField = SOURCE_ID_FIELD_BY_EVENT[eventName];
    const sourceId = sourceIdField ? (payload[sourceIdField] ?? null) : null;
    const triggeredByField = TRIGGERED_BY_FIELD_BY_EVENT[eventName];
    const triggeredByUserId = triggeredByField ? (payload[triggeredByField] ?? null) : null;

    if (to) {
      await this.#dispatchEmail({
        to,
        eventName,
        payload,
        templateMap: emailTemplates,
        organizationId,
        sourceType,
        sourceId,
        triggeredByUserId,
        from,
        replyTo
      });
    }

    if (OWNER_EVENTS.has(eventName) && this._getOrgOwnerEmailQuery) {
      const ownerEmail = await this._getOrgOwnerEmailQuery.execute({ organizationId });

      if (ownerEmail && ownerEmail !== to) {
        await this.#dispatchEmail({
          to: ownerEmail,
          eventName,
          payload,
          templateMap: emailOwnerTemplates,
          organizationId,
          sourceType,
          sourceId,
          triggeredByUserId,
          from,
          replyTo
        });
      }
    }
  }

  async #dispatchEmail({
    to,
    eventName,
    payload,
    templateMap,
    organizationId,
    sourceType,
    sourceId,
    triggeredByUserId,
    from,
    replyTo
  }) {
    const templateFn = templateMap[eventName];

    if (!templateFn) {
      emailServiceLogger.warn(`[EmailService] No template found for event: ${eventName}`);
      return;
    }

    const { subject, html } = templateFn(payload);
    const recipients = Array.isArray(to) ? to : [to];

    try {
      const response = await sendNotificationEmail({ from, replyTo, to, subject, html });

      if (this._recordNotificationEmailCmd) {
        await this._recordNotificationEmailCmd.execute({
          organizationId,
          triggeredByUserId,
          sourceType,
          sourceId,
          recipients,
          fromAddress: from,
          replyTo,
          subject,
          sourceTrackingId: response?.sourceTrackingId ?? null,
          status: 'sent'
        });
      }
    } catch (err) {
      emailServiceLogger.error(`[EmailService] Failed to send email for ${eventName}:`, err.message);

      if (this._recordNotificationEmailCmd) {
        await this._recordNotificationEmailCmd
          .execute({
            organizationId,
            triggeredByUserId,
            sourceType,
            sourceId,
            recipients,
            fromAddress: from,
            replyTo,
            subject,
            sourceTrackingId: null,
            status: 'failed',
            failureReason: err.message
          })
          .catch(() => {});
      }
    }
  }
}

export const emailService = new EmailService();
