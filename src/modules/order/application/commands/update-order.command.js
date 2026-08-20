import { OrderEntity } from '../../domain/order.entity.js';
import { OrderEvents } from '../../domain/order.events.js';
import { OrderNotFoundError } from '../../domain/order.errors.js';

export class UpdateOrderCommand {
  constructor({ orderRepo, unitOfWork, eventBus }) {
    this._repo = orderRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ id, organizationId, ...fields }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const opts = { transaction };

      const existing = await this._repo.findOrderByIdAndOrg(id, organizationId, opts);
      if (!existing) throw new OrderNotFoundError();

      const payload = OrderEntity.buildUpdatePayload(fields);

      if (Object.keys(payload).length > 0) {
        await this._repo.updateOrder(id, organizationId, payload, opts);
      }

      const updated = await this._repo.findOrderByIdAndOrg(id, organizationId, opts);
      const entity = new OrderEntity(updated);

      __eventsToPublish.push(OrderEvents.orderUpdated(entity.toApiResponse()));

      return entity.toApiResponse();
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
