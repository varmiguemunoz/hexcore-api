import { ConversationNotFoundError } from '../../../communications/domain/communications.errors.js';

export class GetConversationNotesQuery {
  constructor({ commRepo }) {
    this._commRepo = commRepo;
  }

  async execute({ organizationId, conversationId, page = 1, limit = 50 }) {
    const conversation = await this._commRepo.getConversationById({
      organizationId,
      conversationId,
      page: 1,
      limit: 1
    });
    if (!conversation) throw new ConversationNotFoundError();

    return this._commRepo.getConversationNotes({ organizationId, conversationId, page, limit });
  }
}
