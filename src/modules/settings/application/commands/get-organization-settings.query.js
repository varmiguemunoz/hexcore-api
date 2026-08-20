import { OrganizationNotFoundError } from '../../domain/settings.errors.js';

export class GetOrganizationSettingsQuery {
  constructor({ settingsRepo }) {
    this._settingsRepo = settingsRepo;
  }

  async execute({ organizationId }) {
    const organization = await this._settingsRepo.findOrganization({
      where: { id: organizationId, active: true }
    });

    if (!organization) {
      throw new OrganizationNotFoundError();
    }

    return {
      organization: {
        id: organization.id,
        companyName: organization.companyName,
        legalName: organization.legalName,
        email: organization.email,
        phone: organization.phone,
        website: organization.website,
        address: organization.address,
        city: organization.city,
        state: organization.state,
        zipCode: organization.zipCode,
        taxId: organization.taxId,
        businessType: organization.businessType,
        timezone: organization.timezone,
        currency: organization.currency,
        createdAt: organization.createdAt,
        updatedAt: organization.updatedAt
      }
    };
  }
}
