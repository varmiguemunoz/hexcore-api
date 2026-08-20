export class GetReferralSourcesQuery {
  constructor({ leadContactRepo }) {
    this._repo = leadContactRepo;
  }

  async execute({ organizationId, search, type }) {
    const sources = await this._repo.findReferralSources({ organizationId, search, type });
    return sources.map((s) => ({
      id: s.id,
      organizationName: s.organizationName,
      partnerType: s.partnerType,
      mainPhone: s.mainPhone ?? null,
      generalEmail: s.generalEmail ?? null
    }));
  }
}
