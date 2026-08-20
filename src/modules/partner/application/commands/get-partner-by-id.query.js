import { PartnerNotFoundError } from '../../domain/partner.errors.js';
import { formatPartnerForApi } from '../../domain/format-partner-response.js';

export class GetPartnerByIdQuery {
  constructor({ partnerRepo }) {
    this._partnerRepo = partnerRepo;
  }

  async execute({ partnerId, organizationId }) {
    const partner = await this._partnerRepo.findPartnerByIdAndOrg(partnerId, organizationId);
    if (!partner) throw new PartnerNotFoundError();

    return { partner: formatPartnerForApi(partner) };
  }
}
