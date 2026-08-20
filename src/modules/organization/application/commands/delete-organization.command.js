import { OrganizationNotFoundError } from '../../domain/organization.errors.js';
import { OrganizationEvents } from '../../domain/organization.events.js';

export class DeleteOrganizationCommand {
  constructor({ organizationRepo, eventBus }) {
    this._organizationRepo = organizationRepo;
    this._eventBus = eventBus;
  }

  async execute({ organizationId, userId }) {
    const organization = await this._organizationRepo.findOne({
      where: { id: organizationId, ownerId: userId, active: true }
    });

    if (!organization)
      throw new OrganizationNotFoundError("Organization not found or you don't have permission to delete");

    await this._organizationRepo.update(
      { active: false },
      { where: { id: organizationId, ownerId: userId, active: true } }
    );

    await this._eventBus.publish(OrganizationEvents.organizationDeleted(organizationId, { companyName: organization.companyName }));
  }
}
