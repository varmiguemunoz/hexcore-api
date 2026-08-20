export class GetReferralSourcesQuery {
  constructor({ referralSourceRepository }) {
    this._referralSourceRepository = referralSourceRepository;
  }

  async execute({ organizationId }) {
    return this._referralSourceRepository.findActiveReferralSourcesByOrganizationId(organizationId);
  }
}
