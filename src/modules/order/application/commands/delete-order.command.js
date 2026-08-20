import { OrderEvents } from '../../domain/order.events.js';
import { OrderNotFoundError } from '../../domain/order.errors.js';

export class DeleteOrderCommand {
  constructor({ orderRepo, unitOfWork, eventBus }) {
    this._repo = orderRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ id, organizationId }) {
    const __eventsToPublish = [];

    await this._unitOfWork.run(async (transaction) => {
      const opts = { transaction };

      const existing = await this._repo.findOrderByIdAndOrg(id, organizationId, opts);
      if (!existing) throw new OrderNotFoundError();

      const result = await this._repo.softDeleteOrder(id, organizationId, opts);
      if (!result?.count) throw new OrderNotFoundError();

      __eventsToPublish.push(OrderEvents.orderDeleted({ id, organizationId }));
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }
  }
}
