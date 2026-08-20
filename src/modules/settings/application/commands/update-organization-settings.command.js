import { OrganizationNotFoundError } from '../../domain/settings.errors.js';
import { SettingsEvents } from '../../domain/settings.events.js';

const ALLOWED_FIELDS = [
  'companyName',
  'legalName',
  'email',
  'phone',
  'website',
  'address',
  'city',
  'state',
  'zipCode',
  'taxId',
  'businessType',
  'timezone',
  'currency'
];

export class UpdateOrganizationSettingsCommand {
  constructor({ settingsRepo, unitOfWork, eventBus }) {
    this._settingsRepo = settingsRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ organizationId, updatedBy, ...fields }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const organization = await this._settingsRepo.findOrganization({
        where: { id: organizationId, active: true }
      });

      if (!organization) {
        throw new OrganizationNotFoundError();
      }

      // Filter only allowed fields
      const updateFields = {};
      ALLOWED_FIELDS.forEach((field) => {
        if (fields[field] !== undefined) {
          updateFields[field] = fields[field];
        }
      });

      if (Object.keys(updateFields).length > 0) {
        await this._settingsRepo.updateOrganization(updateFields, {
          where: { id: organizationId },
          transaction
        });
      }

      // Create activity log
      await this._settingsRepo.createActivity(
        {
          organizationId,
          action: 'organization_settings_updated',
          description: 'Organization settings were updated',
          entityType: 'organization',
          entityId: organizationId,
          userId: updatedBy
        },
        { transaction }
      );

      // Return updated org
      const updated = await this._settingsRepo.findOrganization({
        where: { id: organizationId }
      });

      __eventsToPublish.push(SettingsEvents.organizationSettingsUpdated(organizationId, Object.keys(updateFields)));

      return {
        organization: {
          id: updated.id,
          companyName: updated.companyName,
          legalName: updated.legalName,
          email: updated.email,
          phone: updated.phone,
          businessType: updated.businessType,
          updatedAt: updated.updatedAt
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
