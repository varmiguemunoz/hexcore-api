import { CommunicationsContact } from '../../domain/entities/communications-contact.entity.js';

export class UpdateContactDndCommand {
  constructor({ unitOfWork, commRepo }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
  }

  async execute({ organizationId, contactId, dndSms, dndEmail, dndCalls, dndAi }) {
    const contact = await this._commRepo.getContactById({ organizationId, contactId });
    CommunicationsContact.assertExists(contact);

    const updates = {};
    if (dndSms !== undefined) updates.dndSms = dndSms;
    if (dndEmail !== undefined) updates.dndEmail = dndEmail;
    if (dndCalls !== undefined) updates.dndCalls = dndCalls;
    if (dndAi !== undefined) updates.dndAi = dndAi;

    CommunicationsContact.assertDndUpdatesPresent(updates);

    return this._unitOfWork.run(async (transaction) => {
      return this._commRepo.updateContact(contactId, organizationId, updates, { transaction });
    });
  }
}
