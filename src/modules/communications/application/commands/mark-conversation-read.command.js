import { ConversationEntity } from '../../domain/entities/conversation.entity.js';

export class MarkConversationReadCommand {
  constructor({ unitOfWork, commRepo }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
  }

  async execute({ organizationId, conversationId }) {
    const { conversation } = (await this._commRepo.getConversationById({ organizationId, conversationId })) ?? {};
    ConversationEntity.assertExists(conversation);

    await this._unitOfWork.run(async (transaction) => {
      await this._commRepo.markConversationMessagesRead(conversationId, { transaction });
      await this._commRepo.updateConversation(conversationId, { unreadCount: 0 }, { transaction });
    });

    return { success: true };
  }
}
