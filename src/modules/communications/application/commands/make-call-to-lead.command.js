import { CallFailedError, LeadNotFoundError } from '../../domain/communications.errors.js';
import { CommunicationsEvents } from '../../domain/communications.events.js';
import { CommunicationsContact } from '../../domain/entities/communications-contact.entity.js';
import { ConversationEntity } from '../../domain/entities/conversation.entity.js';

export class MakeCallToLeadCommand {
  constructor({ unitOfWork, commRepo, eventBus, twilioVoiceClient, appBaseUrl }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
    this._eventBus = eventBus;
    this._twilioVoiceClient = twilioVoiceClient;
    this._appBaseUrl = appBaseUrl;
  }

  async execute({ organizationId, leadId, sentByUserId }) {
    const leadData = await this._commRepo.findLeadPatientPhone({ organizationId, leadId });
    if (!leadData) throw new LeadNotFoundError();

    const { phone, firstName, lastName, email } = leadData;
    CommunicationsContact.assertPhoneValid(phone);

    let contact = await this._commRepo.findContactByPhone({ organizationId, phone });

    if (!contact) {
      contact = await this._unitOfWork.run(async (transaction) => {
        return this._commRepo.createContact(
          {
            organizationId,
            type: 'lead',
            firstName,
            lastName,
            email: email ?? null,
            phone,
            createdFrom: 'communications'
          },
          { transaction }
        );
      });
    }

    CommunicationsContact.assertExists(contact);
    CommunicationsContact.assertNotDndForCalls(contact);
    CommunicationsContact.assertHasChannelAddress(contact, 'call');

    const conversation = await this._commRepo.getOrCreateConversation({
      organizationId,
      contactId: contact.id
    });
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
          to: phone,
          sentByUserId
        },
        { transaction }
      );
    });

    try {
      const statusCallbackUrl = `${this._appBaseUrl}/api/v1/communications/webhooks/call-status/${organizationId}`;
      const call = await this._twilioVoiceClient.initiateCall({
        to: phone,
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

    return { message, contact, conversation };
  }
}
