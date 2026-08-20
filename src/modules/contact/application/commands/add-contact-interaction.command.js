import { ContactNotFoundError } from '../../domain/contact.errors.js';
import { ContactEvents } from '../../domain/contact.events.js';

export class AddContactInteractionCommand {
  constructor({ contactRepo, unitOfWork, eventBus }) {
    this._contactRepo = contactRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ contactId, organizationId, action, description, occurredAt, createdBy, metadata }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const contact = await this._contactRepo.findActiveContact({ contactId, organizationId }, { transaction });
      if (!contact) throw new ContactNotFoundError();

      const interaction = await this._contactRepo.createActivity(
        {
          organizationId,
          action,
          description,
          entityType: 'contact',
          entityId: contactId,
          userId: createdBy,
          occurredAt,
          metadata
        },
        { transaction }
      );

      await this._contactRepo.updateContact({ lastActivity: occurredAt }, { where: { id: contactId }, transaction });

      __eventsToPublish.push(ContactEvents.contactInteractionAdded(contactId, organizationId));

      return { interaction };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
