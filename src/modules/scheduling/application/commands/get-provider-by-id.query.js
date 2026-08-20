import { ProviderNotFoundError } from '../../domain/scheduling.errors.js';

export class GetProviderByIdQuery {
  constructor({ schedulingRepo }) {
    this._schedulingRepo = schedulingRepo;
  }

  async execute({ providerId, organizationId }) {
    const provider = await this._schedulingRepo.findProviderByIdWithLocation(providerId, organizationId);
    if (!provider) throw new ProviderNotFoundError();

    return { provider };
  }
}
