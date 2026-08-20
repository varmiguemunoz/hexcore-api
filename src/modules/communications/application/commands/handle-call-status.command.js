import { CommunicationsEvents } from '../../domain/communications.events.js';

// Twilio call status → internal message status
const CALL_STATUS_MAP = {
  queued: 'queued',
  ringing: 'sending',
  'in-progress': 'sending',
  completed: 'delivered',
  busy: 'failed',
  'no-answer': 'failed',
  canceled: 'failed',
  failed: 'failed'
};

export class HandleCallStatusCommand {
  constructor({ commRepo, eventBus }) {
    this._commRepo = commRepo;
    this._eventBus = eventBus;
  }

  async execute({ organizationId, callSid, callStatus, errorCode, errorMessage }) {
    const mappedStatus = CALL_STATUS_MAP[callStatus];
    if (!mappedStatus || !callSid) return null;

    const message = await this._commRepo.findMessageByTwilioSid({ organizationId, twilioMessageSid: callSid });
    if (!message) return null;

    const failureReason = mappedStatus === 'failed'
      ? errorMessage || (errorCode ? `Twilio error ${errorCode}` : `Call ${callStatus}`)
      : undefined;

    const updated = await this._commRepo.updateMessageStatus(message.id, { status: mappedStatus, failureReason });

    const { conversation } =
      (await this._commRepo.getConversationById({
        organizationId,
        conversationId: message.conversationId
      })) ?? {};

    this._eventBus.publish(CommunicationsEvents.messageStatusUpdated(updated, conversation));

    return updated;
  }
}
