import { MessageEntity } from '../../domain/entities/message.entity.js';
import { ConversationNoteNotFoundError } from '../../domain/communications.errors.js';

export class UpdateConversationNoteCommand {
  constructor({ unitOfWork, commRepo }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
  }

  async execute({ organizationId, conversationId, noteId, body }) {
    MessageEntity.assertBodyNotEmpty(body);

    const note = await this._commRepo.getNoteById({ organizationId, conversationId, noteId });
    if (!note) throw new ConversationNoteNotFoundError();

    return this._unitOfWork.run(async (transaction) => {
      return this._commRepo.updateMessage(noteId, { body }, { transaction });
    });
  }
}
