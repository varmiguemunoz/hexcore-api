import { formatPartnerForApi } from '../../domain/format-partner-response.js';

function toPlainObject(value) {
  if (!value) return {};
  return typeof value.get === 'function' ? value.get({ plain: true }) : value;
}

export class GetAllPartnersQuery {
  constructor({ partnerRepo, partnerAnalyticsRepo }) {
    this._repo = partnerRepo;
    this._analyticsRepo = partnerAnalyticsRepo;
  }

  async execute({ organizationId, page = 1, limit = 10, search, status, sortBy, sortOrder }) {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;

    const { count, rows: partners } = await this._analyticsRepo.findPartnersWithLeadMetrics({
      organizationId,
      page: pageNum,
      limit: limitNum,
      search,
      status,
      sortBy,
      sortOrder
    });

    const formattedPartners = partners.map((p) => formatPartnerForApi(toPlainObject(p)));

    return {
      partners: formattedPartners,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(count / limitNum),
        totalItems: count,
        itemsPerPage: limitNum
      }
    };
  }
}
