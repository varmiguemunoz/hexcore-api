export class GetMarketingChannelsQuery {
  constructor({ leadMarketingChannelRepository }) {
    this._leadMarketingChannelRepository = leadMarketingChannelRepository;
  }

  async execute({ organizationId }) {
    return this._leadMarketingChannelRepository.findActiveMarketingChannelsByOrganizationId(organizationId);
  }
}
