import { ContactNotFoundError } from '../../domain/contact.errors.js';
import { ContactEvents } from '../../domain/contact.events.js';

export class DeleteContactCommand {
  constructor({ contactRepo, unitOfWork, eventBus }) {
    this._contactRepo = contactRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ contactId, organizationId, deletedBy }) {
    await this._unitOfWork.run(async (transaction) => {
      const contact = await this._contactRepo.findActiveContact({ contactId, organizationId }, { transaction });
      if (!contact) throw new ContactNotFoundError();

      await this._contactRepo.updateContact(
        { active: false },
        { where: { id: contactId, organizationId }, transaction }
      );

      await this._contactRepo.createActivity(
        {
          organizationId,
          action: 'contact_deleted',
          description: `Contact ${contactId} deleted`,
          entityType: 'contact',
          entityId: contactId,
          userId: deletedBy
        },
        { transaction }
      );
    });

    await this._eventBus.publish(ContactEvents.contactDeleted(contactId, organizationId));
  }
}
