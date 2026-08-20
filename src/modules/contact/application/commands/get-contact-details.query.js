import { ContactNotFoundError } from '../../domain/contact.errors.js';

export class GetContactDetailsQuery {
  constructor({ contactRepo }) {
    this._contactRepo = contactRepo;
  }

  async execute({ contactId, organizationId }) {
    const contact = await this._contactRepo.findActiveContact({ contactId, organizationId });
    if (!contact) throw new ContactNotFoundError();

    const interactions = await this._contactRepo.findInteractions({ contactId, organizationId });

    return { contact, interactions };
  }
}
