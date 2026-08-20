import { ConversationEntity } from '../../domain/entities/conversation.entity.js';
import { MessageEntity } from '../../domain/entities/message.entity.js';

export class AddConversationNoteCommand {
  constructor({ unitOfWork, commRepo }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
  }

  async execute({ organizationId, conversationId, body, sentByUserId }) {
    MessageEntity.assertBodyNotEmpty(body);

    const { conversation } = (await this._commRepo.getConversationById({ organizationId, conversationId })) ?? {};
    ConversationEntity.assertExists(conversation);

    return this._unitOfWork.run(async (transaction) => {
      return this._commRepo.createMessage(
        {
          conversationId,
          organizationId,
          direction: 'outbound',
          channel: 'note',
          body,
          status: 'delivered',
          from: '',
          to: '',
          sentByUserId
        },
        { transaction }
      );
    });
  }
}
