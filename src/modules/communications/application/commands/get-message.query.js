import { ConversationNotFoundError } from '../../../communications/domain/communications.errors.js';

export class GetConversationByIdQuery {
  constructor({ commRepo }) {
    this._commRepo = commRepo;
  }

  async execute({ organizationId, conversationId, page = 1, limit = 10 }) {
    const result = await this._commRepo.getConversationById({
      organizationId,
      conversationId,
      page,
      limit
    });
    if (!result) throw new ConversationNotFoundError();
    const { conversation, messagesTotal } = result;
    return {
      ...Object.assign({}, conversation),
      messagesPagination: {
        total: messagesTotal,
        page,
        limit,
        hasMore: page * limit < messagesTotal
      }
    };
  }
}
