import { OrganizationNotFoundError } from '../../domain/organization.errors.js';
import { OrganizationEvents } from '../../domain/organization.events.js';

export class UpdateOrganizationCommand {
  constructor({ organizationRepo, eventBus }) {
    this._organizationRepo = organizationRepo;
    this._eventBus = eventBus;
  }

  async execute({ organizationId, userId, name, description }) {
    const organization = await this._organizationRepo.findOne({
      where: { id: organizationId, ownerId: userId, active: true }
    });

    if (!organization)
      throw new OrganizationNotFoundError("Organization not found or you don't have permission to update");

    await this._organizationRepo.update(
      { name, description },
      { where: { id: organizationId, ownerId: userId, active: true } }
    );

    const updatedOrg = await this._organizationRepo.findOne({
      where: { id: organizationId, active: true }
    });

    await this._eventBus.publish(OrganizationEvents.organizationUpdated(updatedOrg));

    return updatedOrg;
  }
}
