import { OrderEntity } from '../../domain/order.entity.js';
import { OrderEvents } from '../../domain/order.events.js';

export class CreateOrderCommand {
  constructor({ orderRepo, unitOfWork, eventBus }) {
    this._repo = orderRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute(data) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const opts = { transaction };

      const payload = OrderEntity.buildCreatePayload(data);
      const created = await this._repo.createOrder(payload, opts);
      const entity = new OrderEntity(created);

      __eventsToPublish.push(OrderEvents.orderCreated(entity.toApiResponse()));

      return entity.toApiResponse();
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
