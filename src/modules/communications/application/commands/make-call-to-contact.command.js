import { CallFailedError } from '../../domain/communications.errors.js';
import { CommunicationsEvents } from '../../domain/communications.events.js';
import { CommunicationsContact } from '../../domain/entities/communications-contact.entity.js';
import { ConversationEntity } from '../../domain/entities/conversation.entity.js';

export class MakeCallToContactCommand {
  constructor({ unitOfWork, commRepo, eventBus, twilioVoiceClient, appBaseUrl }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
    this._eventBus = eventBus;
    this._twilioVoiceClient = twilioVoiceClient;
    this._appBaseUrl = appBaseUrl;
  }

  async execute({ organizationId, contactId, sentByUserId }) {
    const contact = await this._commRepo.getContactById({ organizationId, contactId });
    CommunicationsContact.assertExists(contact);
    CommunicationsContact.assertNotDndForCalls(contact);
    CommunicationsContact.assertHasChannelAddress(contact, 'call');

    const conversation = await this._commRepo.getOrCreateConversation({ organizationId, contactId });
    ConversationEntity.assertExists(conversation);

    const message = await this._unitOfWork.run(async (transaction) => {
      return this._commRepo.createMessage(
        {
          conversationId: conversation.id,
          organizationId,
          direction: 'outbound',
          channel: 'call',
          body: '',
          status: 'pending',
          from: '',
          to: contact.phone,
          sentByUserId
        },
        { transaction }
      );
    });

    try {
      const statusCallbackUrl = `${this._appBaseUrl}/api/v1/communications/webhooks/call-status/${organizationId}`;
      const call = await this._twilioVoiceClient.initiateCall({
        to: contact.phone,
        statusCallbackUrl
      });

      if (call) {
        await this._unitOfWork.run(async (transaction) => {
          await this._commRepo.updateMessageStatus(
            message.id,
            { status: 'queued', twilioMessageSid: call.sid },
            { transaction }
          );
          await this._commRepo.updateConversation(
            conversation.id,
            { lastMessageAt: new Date(), lastMessagePreview: 'Outbound call' },
            { transaction }
          );
        });
        message.status = 'queued';
        message.twilioMessageSid = call.sid;
      }
    } catch (err) {
      await this._unitOfWork.run(async (transaction) => {
        await this._commRepo.updateMessageStatus(
          message.id,
          { status: 'failed', failureReason: err.message },
          { transaction }
        );
      });
      throw new CallFailedError(err.message);
    }

    this._eventBus.publish(CommunicationsEvents.messageSent(message, conversation));

    return message;
  }
}
