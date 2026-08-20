import { CommunicationsContact } from '../../domain/entities/communications-contact.entity.js';

export class StartConversationCommand {
  constructor({ commRepo }) {
    this._commRepo = commRepo;
  }

  async execute({ organizationId, contactId }) {
    const contact = await this._commRepo.getContactById({ organizationId, contactId });
    CommunicationsContact.assertExists(contact);

    const conversation = await this._commRepo.getOrCreateConversation({ organizationId, contactId });

    return conversation;
  }
}
