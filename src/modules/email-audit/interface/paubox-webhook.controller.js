export class PauboxWebhookController {
  constructor({ processPauboxWebhookEventCmd, appLogger }) {
    this._processPauboxWebhookEventCmd = processPauboxWebhookEventCmd;
    this._appLogger = appLogger;

    this.handleWebhook = this.handleWebhook.bind(this);
  }

  async handleWebhook(request, reply) {
    const { event_name: eventName, payload } = request.body ?? {};

    try {
      await this._processPauboxWebhookEventCmd.execute({ eventName, payload });
    } catch (err) {
      this._appLogger.error('Error processing Paubox webhook event', {
        operation: 'paubox.webhook.error',
        eventName,
        error: err.message
      });
    }

    return reply.status(200).send('OK');
  }
}
