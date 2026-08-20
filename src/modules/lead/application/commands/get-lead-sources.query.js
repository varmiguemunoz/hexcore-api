import { SOURCES } from '../../domain/lead.fields.js';

export class GetLeadSourcesQuery {
  constructor({ leadRepo, leadActivityRepo }) {
    this._repo = leadRepo;
    this._leadActivityRepo = leadActivityRepo;
  }

  async execute({ organizationId }) {
    if (!organizationId) {
      return { sources: SOURCES, isFirstLead: false, adminAccount: null };
    }

    const count = await this._repo.countLeads(organizationId);
    const isFirstLead = count === 0;

    if (!isFirstLead) {
      return { sources: SOURCES, isFirstLead: false, adminAccount: null };
    }

    const org = await this._leadActivityRepo.findOrganization(organizationId);
    const admin = org?.ownerId ? await this._leadActivityRepo.findUserById(org.ownerId) : null;

    return {
      sources: SOURCES,
      isFirstLead: true,
      adminAccount: admin ? this.#buildAdminAccount(admin) : null
    };
  }

  #buildAdminAccount(admin) {
    return {
      id: admin.id,
      name: `${admin.firstName} ${admin.lastName}`.trim(),
      email: admin.email
    };
  }
}
