import { ConversationEntity } from '../../domain/entities/conversation.entity.js';

export class UpdateConversationTagsCommand {
  constructor({ unitOfWork, commRepo }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
  }

  async execute({ organizationId, conversationId, tags }) {
    const normalizedTags = tags.map((t) => t.trim());

    ConversationEntity.assertTagsValid(normalizedTags);

    const { conversation } = (await this._commRepo.getConversationById({ organizationId, conversationId })) ?? {};
    ConversationEntity.assertExists(conversation);

    return this._unitOfWork.run(async (transaction) => {
      return this._commRepo.updateConversation(conversationId, { tags: normalizedTags }, { transaction });
    });
  }
}
