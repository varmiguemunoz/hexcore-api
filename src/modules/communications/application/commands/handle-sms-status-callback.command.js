import { CommunicationsEvents } from '../../domain/communications.events.js';

const STATUS_MAP = {
  accepted: 'queued',
  queued: 'queued',
  sending: 'sending',
  sent: 'sent',
  delivered: 'delivered',
  undelivered: 'failed',
  failed: 'failed'
};

export class HandleSmsStatusCallbackCommand {
  constructor({ commRepo, eventBus }) {
    this._commRepo = commRepo;
    this._eventBus = eventBus;
  }

  async execute({ organizationId, twilioMessageSid, messageStatus, errorCode, errorMessage }) {
    const mappedStatus = STATUS_MAP[messageStatus];
    if (!mappedStatus || !twilioMessageSid) return null;

    const message = await this._commRepo.findMessageByTwilioSid({ organizationId, twilioMessageSid });
    if (!message) return null;

    const failureReason =
      mappedStatus === 'failed'
        ? errorMessage || (errorCode ? `Twilio error ${errorCode}` : 'Message not delivered')
        : undefined;

    const updated = await this._commRepo.updateMessageStatus(message.id, {
      status: mappedStatus,
      failureReason
    });

    const { conversation } =
      (await this._commRepo.getConversationById({
        organizationId,
        conversationId: message.conversationId
      })) ?? {};

    this._eventBus.publish(CommunicationsEvents.messageStatusUpdated(updated, conversation));

    return updated;
  }
}
