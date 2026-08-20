import { CommunicationsEvents } from '../../domain/communications.events.js';
import { CommunicationsContact } from '../../domain/entities/communications-contact.entity.js';
import { MessageEntity } from '../../domain/entities/message.entity.js';

export class HandleInboundSmsCommand {
  constructor({ unitOfWork, commRepo, eventBus, fileRepo, mmsFetchProducer }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
    this._eventBus = eventBus;
    this._fileRepo = fileRepo ?? null;
    this._mmsFetchProducer = mmsFetchProducer ?? null;
  }

  async execute(payload) {
    const {
      organizationId,
      from,
      to,
      body = '',
      twilioMessageSid,
      numMedia: numMediaRaw,
      mediaUrls = [],
      mediaContentTypes = []
    } = payload;

    const numMedia = Math.max(0, parseInt(numMediaRaw, 10) || 0);
    const hasMedia = numMedia > 0;

    CommunicationsContact.assertPhoneValid(from);
    if (!hasMedia) {
      MessageEntity.assertBodyNotEmpty(body);
    }

    const normalizedPhone = CommunicationsContact.normalizePhone(from);
    const normalizedTo = CommunicationsContact.normalizePhone(to);

    if (twilioMessageSid) {
      const existing = await this._commRepo.findMessageByTwilioSid({ organizationId, twilioMessageSid });
      if (existing) {
        if (hasMedia) {
          await this.#enqueueMissingMedia({
            organizationId,
            messageId: existing.id,
            twilioMessageSid,
            numMedia,
            mediaUrls,
            mediaContentTypes
          });
        }
        return existing;
      }
    }

    let contact = await this._commRepo.findContactByPhone({
      organizationId,
      phone: normalizedPhone
    });

    let result;
    try {
      result = await this._unitOfWork.run(async (transaction) => {
        let resolvedContact = contact;

        if (!resolvedContact) {
          resolvedContact = await this._commRepo.createContact(
            {
              organizationId,
              type: 'individual',
              phone: normalizedPhone,
              firstName: normalizedPhone,
              email: '',
              createdFrom: 'inbound_sms'
            },
            { transaction }
          );
        }

        const conv = await this._commRepo.getOrCreateConversation(
          { organizationId, contactId: resolvedContact.id },
          { transaction }
        );

        const reopenConv =
          conv.status !== 'open'
            ? await this._commRepo.updateConversation(conv.id, { status: 'open' }, { transaction })
            : conv;

        const messageBody = body || `📎 ${numMedia} attachment${numMedia > 1 ? 's' : ''}`;

        const msg = await this._commRepo.createMessage(
          {
            conversationId: reopenConv.id,
            organizationId,
            direction: 'inbound',
            channel: 'sms',
            body: messageBody,
            status: 'delivered',
            from: normalizedPhone,
            to: normalizedTo,
            twilioMessageSid
          },
          { transaction }
        );

        await this._commRepo.updateConversation(
          reopenConv.id,
          {
            lastMessageAt: new Date(),
            lastMessagePreview: messageBody.substring(0, 100),
            unreadCount: (reopenConv.unreadCount ?? 0) + 1
          },
          { transaction }
        );

        if (body) {
          const consentAction = MessageEntity.detectSmsConsentAction(body);
          if (consentAction === 'opt_out' && !resolvedContact.dndSms) {
            await this._commRepo.updateContact(resolvedContact.id, organizationId, { dndSms: true }, { transaction });
          } else if (consentAction === 'opt_in' && resolvedContact.dndSms) {
            await this._commRepo.updateContact(resolvedContact.id, organizationId, { dndSms: false }, { transaction });
          }
        }

        return { message: msg, conversation: reopenConv };
      });
    } catch (err) {
      if (isDuplicateTwilioSidError(err) && twilioMessageSid) {
        const existing = await this._commRepo.findMessageByTwilioSid({ organizationId, twilioMessageSid });
        if (existing) {
          if (hasMedia) {
            await this.#enqueueMissingMedia({
              organizationId,
              messageId: existing.id,
              twilioMessageSid,
              numMedia,
              mediaUrls,
              mediaContentTypes
            });
          }
          return existing;
        }
      }
      throw err;
    }

    if (hasMedia) {
      await this.#enqueueMissingMedia({
        organizationId,
        messageId: result.message.id,
        twilioMessageSid,
        numMedia,
        mediaUrls,
        mediaContentTypes
      });
    }

    this._eventBus.publish(CommunicationsEvents.messageReceived(result.message, result.conversation));

    return result.message;
  }

  async #enqueueMissingMedia({ organizationId, messageId, twilioMessageSid, numMedia, mediaUrls, mediaContentTypes }) {
    if (!this._mmsFetchProducer || !this._fileRepo) return;

    const numericMessageId = Number(messageId);

    for (let index = 0; index < numMedia; index++) {
      const mediaUrl = mediaUrls[index];
      if (!mediaUrl) continue;

      const existing = await this._fileRepo.findFileByCommMessageMedia({
        organizationId,
        messageId: numericMessageId,
        mediaIndex: index
      });
      if (existing) continue;

      await this._mmsFetchProducer.add({
        organizationId,
        messageId: numericMessageId,
        twilioMessageSid,
        mediaIndex: index,
        mediaUrl,
        contentType: mediaContentTypes[index] ?? null
      });
    }
  }
}

function isDuplicateTwilioSidError(err) {
  if (err?.code !== 'P2002') return false;
  const target = err?.meta?.target;
  const targetStr = Array.isArray(target) ? target.join(',') : String(target ?? '');
  return targetStr.includes('twilio_message_sid') || targetStr === '';
}
