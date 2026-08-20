import { CommunicationsEvents } from '../../domain/communications.events.js';
import { ConversationEntity } from '../../domain/entities/conversation.entity.js';

export class UpdateConversationStatusCommand {
  constructor({ unitOfWork, commRepo, eventBus }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
    this._eventBus = eventBus;
  }

  async execute({ organizationId, conversationId, status }) {
    const { conversation } = (await this._commRepo.getConversationById({ organizationId, conversationId })) ?? {};
    ConversationEntity.assertExists(conversation);
    ConversationEntity.assertValidStatusTransition(conversation.status, status);

    const previousStatus = conversation.status;

    const updated = await this._unitOfWork.run(async (transaction) => {
      return this._commRepo.updateConversation(conversationId, { status }, { transaction });
    });

    this._eventBus.publish(CommunicationsEvents.conversationStatusChanged(updated, previousStatus));

    return updated;
  }
}
