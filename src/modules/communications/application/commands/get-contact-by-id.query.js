import { CommContactNotFoundError } from '../../../communications/domain/communications.errors.js';

export class GetCommContactByIdQuery {
  constructor({ commRepo }) {
    this._commRepo = commRepo;
  }

  async execute({ organizationId, contactId }) {
    const contact = await this._commRepo.getContactById({ organizationId, contactId });
    if (!contact) throw new CommContactNotFoundError();
    return contact;
  }
}
