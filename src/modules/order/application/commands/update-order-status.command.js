import { OrderEntity } from '../../domain/order.entity.js';
import { OrderEvents } from '../../domain/order.events.js';
import { OrderNotFoundError, InvalidOrderStatusError } from '../../domain/order.errors.js';

const ALLOWED_STATUSES = ['pending', 'approved', 'in_progress', 'completed', 'cancelled'];

export class UpdateOrderStatusCommand {
  constructor({ orderRepo, unitOfWork, eventBus }) {
    this._repo = orderRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ id, organizationId, status }) {
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new InvalidOrderStatusError(`Status must be one of: ${ALLOWED_STATUSES.join(', ')}`);
    }

    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const opts = { transaction };

      const existing = await this._repo.findOrderByIdAndOrg(id, organizationId, opts);
      if (!existing) throw new OrderNotFoundError();

      await this._repo.updateOrder(id, organizationId, { status }, opts);

      const updated = await this._repo.findOrderByIdAndOrg(id, organizationId, opts);
      const entity = new OrderEntity(updated);

      __eventsToPublish.push(OrderEvents.orderStatusChanged(entity.toApiResponse()));

      return entity.toApiResponse();
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
