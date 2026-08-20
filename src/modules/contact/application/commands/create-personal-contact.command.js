import { ContactDuplicateError } from '../../domain/contact.errors.js';
import { ContactEvents } from '../../domain/contact.events.js';

export class CreatePersonalContactCommand {
  constructor({ contactRepo, unitOfWork, eventBus }) {
    this._contactRepo = contactRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({
    organizationId,
    createdBy,
    firstName,
    lastName,
    email,
    phone,
    dateOfBirth,
    address,
    city,
    state,
    zipCode,
    createdFrom = 'manual',
    sourceId,
    lastActivity,
    notes,
    tags
  }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const existing = await this._contactRepo.findPersonalDuplicate({ organizationId, email, phone }, { transaction });
      if (existing) throw new ContactDuplicateError();

      const contact = await this._contactRepo.createContact(
        {
          organizationId,
          type: 'personal',
          firstName,
          lastName,
          email,
          phone,
          dateOfBirth,
          address,
          city,
          state,
          zipCode,
          createdFrom,
          sourceId,
          lastActivity,
          notes,
          tags
        },
        { transaction }
      );

      await this._contactRepo.createActivity(
        {
          organizationId,
          action: 'contact_created',
          description: `Contact ${contact.id} created`,
          entityType: 'contact',
          entityId: contact.id,
          userId: createdBy,
          metadata: { type: contact.type }
        },
        { transaction }
      );

      __eventsToPublish.push(ContactEvents.contactCreated(contact.id, organizationId, 'personal'));

      return { contact };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
