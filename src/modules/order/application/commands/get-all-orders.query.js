import { OrderEntity } from '../../domain/order.entity.js';

export class GetAllOrdersQuery {
  constructor({ orderRepo }) {
    this._repo = orderRepo;
  }

  async execute({ organizationId, page = 1, limit = 10, search, status, orderType }) {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;

    const { count, rows } = await this._repo.findOrders({
      organizationId,
      page: pageNum,
      limit: limitNum,
      search,
      status,
      orderType
    });

    return {
      orders: rows.map((r) => new OrderEntity(r).toApiResponse()),
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(count / limitNum),
        totalItems: count,
        itemsPerPage: limitNum
      }
    };
  }
}
