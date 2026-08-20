import { MessageSendFailedError } from '../../domain/communications.errors.js';
import { CommunicationsEvents } from '../../domain/communications.events.js';
import { CommunicationsContact } from '../../domain/entities/communications-contact.entity.js';
import { ConversationEntity } from '../../domain/entities/conversation.entity.js';
import { MessageEntity } from '../../domain/entities/message.entity.js';
import { A2pRegistrationEntity } from '../../domain/entities/a2p-registration.entity.js';
import { getChannelAdapter } from '../../infrastructure/channels/channel.factory.js';
import { syncA2pBrandAndCampaign } from '../services/a2p-status-sync.service.js';

export class SendMessageCommand {
  constructor({ unitOfWork, commRepo, eventBus, appBaseUrl }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
    this._eventBus = eventBus;
    this._appBaseUrl = appBaseUrl;
  }

  async execute({ organizationId, conversationId, body, channel, sentByUserId, attachments = [] }) {
    MessageEntity.assertChannelValid(channel);

    if (attachments.length === 0) {
      MessageEntity.assertBodyNotEmpty(body);
    }

    const { conversation } = (await this._commRepo.getConversationById({ organizationId, conversationId })) ?? {};
    ConversationEntity.assertExists(conversation);
    ConversationEntity.assertIsOpen(conversation);

    const contact = await this._commRepo.getContactById({
      organizationId,
      contactId: conversation.contactId
    });
    CommunicationsContact.assertExists(contact);
    CommunicationsContact.assertNotDnd(contact, channel);
    CommunicationsContact.assertHasChannelAddress(contact, channel);

    const toAddress = contact.phone;

    let registration = await this._commRepo.getA2pRegistration({ organizationId });
    if (registration?.needsCampaignVerificationSync()) {
      const { reg } = await syncA2pBrandAndCampaign({ commRepo: this._commRepo, organizationId, reg: registration });
      registration = reg;
    }
    A2pRegistrationEntity.assertCanAttemptSend(registration);

    const message = await this._unitOfWork.run(async (transaction) => {
      return this._commRepo.createMessage(
        {
          conversationId,
          organizationId,
          direction: 'outbound',
          channel,
          body: body ?? '',
          status: 'pending',
          from: registration?.phoneNumber ?? '',
          to: toAddress,
          sentByUserId,
          attachments
        },
        { transaction }
      );
    });

    const statusCallback = `${this._appBaseUrl}/api/v1/communications/webhooks/sms/status/${organizationId}`;

    try {
      const adapter = getChannelAdapter(channel);
      const result = await adapter.send({
        to: toAddress,
        body: body ?? '',
        attachments,
        messagingServiceSid: registration?.messagingServiceSid,
        statusCallback
      });

      if (!result?.sid) {
        throw new Error('Twilio did not return a message SID — check that Twilio credentials are configured');
      }

      const statusUpdate = { status: 'sent', twilioMessageSid: result.sid };

      const preview =
        attachments.length > 0 && !body
          ? `📎 ${attachments.length} attachment${attachments.length > 1 ? 's' : ''}`
          : (body ?? '').substring(0, 100);

      await this._unitOfWork.run(async (transaction) => {
        await this._commRepo.updateMessageStatus(message.id, statusUpdate, { transaction });
        await this._commRepo.updateConversation(
          conversationId,
          { lastMessageAt: new Date(), lastMessagePreview: preview },
          { transaction }
        );
      });

      message.status = 'sent';
      message.twilioMessageSid = result.sid;
    } catch (err) {
      await this._unitOfWork.run(async (transaction) => {
        await this._commRepo.updateMessageStatus(
          message.id,
          { status: 'failed', failureReason: err.message },
          { transaction }
        );
      });
      throw new MessageSendFailedError(err.message);
    }

    this._eventBus.publish(CommunicationsEvents.messageSent(message, conversation));

    return message;
  }
}
