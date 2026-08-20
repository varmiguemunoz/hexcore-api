export class GetOrganizationSenderIdentityQuery {
  constructor({ organizationRepo }) {
    this._repo = organizationRepo;
  }

  async execute({ organizationId }) {
    const organization = await this._repo.findById(organizationId);
    if (!organization) return null;

    return {
      companyName: organization.companyName,
      supportEmail: organization.supportEmail
    };
  }
}
