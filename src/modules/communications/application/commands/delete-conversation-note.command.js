import { ConversationNoteNotFoundError } from '../../domain/communications.errors.js';

export class DeleteConversationNoteCommand {
  constructor({ unitOfWork, commRepo }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
  }

  async execute({ organizationId, conversationId, noteId }) {
    const note = await this._commRepo.getNoteById({ organizationId, conversationId, noteId });
    if (!note) throw new ConversationNoteNotFoundError();

    return this._unitOfWork.run(async (transaction) => {
      return this._commRepo.deleteMessage(noteId, { transaction });
    });
  }
}
