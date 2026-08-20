import { OrderEntity } from '../../domain/order.entity.js';
import { OrderNotFoundError } from '../../domain/order.errors.js';

export class GetOrderByIdQuery {
  constructor({ orderRepo }) {
    this._repo = orderRepo;
  }

  async execute({ id, organizationId }) {
    const order = await this._repo.findOrderByIdAndOrg(id, organizationId);
    if (!order) throw new OrderNotFoundError();
    return new OrderEntity(order).toApiResponse();
  }
}
