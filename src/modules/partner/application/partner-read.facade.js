import { GetPartnerHierarchyByIdQuery } from './commands/get-partner-hierarchy-by-id.query.js';
import { PartnerAnalyticsRepository } from '../infrastructure/partner-analytics.repository.js';
import { PartnerRepository } from '../infrastructure/partner.repository.js';

export function createPartnerReadFacade({ prisma }) {
  const partnerRepo = new PartnerRepository({ prisma });
  const partnerAnalyticsRepo = new PartnerAnalyticsRepository({ prisma });

  const getPartnerHierarchyByIdQuery = new GetPartnerHierarchyByIdQuery({
    partnerRepo,
    partnerAnalyticsRepo
  });

  return {
    getPartnerHierarchyByIdQuery
  };
}
