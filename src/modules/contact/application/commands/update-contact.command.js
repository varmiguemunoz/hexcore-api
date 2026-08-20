import { ContactNotFoundError } from '../../domain/contact.errors.js';
import { ContactEvents } from '../../domain/contact.events.js';

const CONTACT_FIELDS = [
  'type',
  'firstName',
  'lastName',
  'dateOfBirth',
  'companyName',
  'companyType',
  'contactPersonName',
  'contactPersonTitle',
  'email',
  'phone',
  'address',
  'city',
  'state',
  'zipCode',
  'website',
  'specialties',
  'practiceAreas',
  'createdFrom',
  'sourceId',
  'lastActivity',
  'notes',
  'tags',
  'active'
];

export class UpdateContactCommand {
  constructor({ contactRepo, unitOfWork, eventBus }) {
    this._contactRepo = contactRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ contactId, organizationId, updatedBy, ...fields }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const contact = await this._contactRepo.findActiveContact({ contactId, organizationId }, { transaction });
      if (!contact) throw new ContactNotFoundError();

      const updateFields = {};
      CONTACT_FIELDS.forEach((field) => {
        if (fields[field] !== undefined) updateFields[field] = fields[field];
      });

      if (Object.keys(updateFields).length > 0) {
        await this._contactRepo.updateContact(updateFields, { where: { id: contactId, organizationId }, transaction });
      }

      await this._contactRepo.createActivity(
        {
          organizationId,
          action: 'contact_updated',
          description: `Contact ${contactId} updated`,
          entityType: 'contact',
          entityId: contactId,
          userId: updatedBy,
          metadata: { updatedFields: Object.keys(updateFields) }
        },
        { transaction }
      );

      __eventsToPublish.push(ContactEvents.contactUpdated(contactId, organizationId));

      const updated = await this._contactRepo.findActiveContact({ contactId, organizationId }, { transaction });
      return { contact: updated };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
