const EVENT_STATUS_MAP = {
  api_mail_log_delivered: 'delivered',
  api_mail_log_temporary_failure: 'temporary_failure',
  api_mail_log_permanent_failure: 'failed'
};

const OPENED_EVENT = 'api_mail_log_opened';

export class ProcessPauboxWebhookEventCommand {
  constructor({ updateEmailDeliveryStatusCmd, recordEmailOpenedCmd, appLogger }) {
    this._updateEmailDeliveryStatusCmd = updateEmailDeliveryStatusCmd;
    this._recordEmailOpenedCmd = recordEmailOpenedCmd;
    this._appLogger = appLogger;
  }

  async execute({ eventName, payload = {} }) {
    const sourceTrackingId = payload.source_tracking_id;

    this._appLogger.info('Paubox webhook event received', {
      operation: 'paubox.webhook',
      eventName,
      sourceTrackingId
    });

    if (!sourceTrackingId) {
      this._appLogger.warn('Paubox webhook event missing source_tracking_id', {
        operation: 'paubox.webhook',
        eventName
      });
      return;
    }

    if (eventName === OPENED_EVENT) {
      await this._recordEmailOpenedCmd.execute({
        sourceTrackingId,
        openedAt: payload.time ? new Date(payload.time) : new Date()
      });
      return;
    }

    if (EVENT_STATUS_MAP[eventName]) {
      await this._updateEmailDeliveryStatusCmd.execute({
        sourceTrackingId,
        status: EVENT_STATUS_MAP[eventName]
      });
      return;
    }

    this._appLogger.warn('Unhandled Paubox webhook event', { operation: 'paubox.webhook', eventName });
  }
}
