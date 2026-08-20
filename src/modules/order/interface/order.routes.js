import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { orderValidations } from './order.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createOrderRouter({ controller, validateAuth, hasPermission }) {
  return async function orderRoutes(fastify) {
    fastify.get('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_ORDERS)],
      handler: controller.getAllOrders
    });

    fastify.get('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_ORDERS),
        validate(orderValidations.orderIdParams, 'params')
      ],
      handler: controller.getOrderById
    });

    fastify.get('/:id/pdf', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_ORDERS),
        validate(orderValidations.orderIdParams, 'params')
      ],
      handler: controller.getOrderPdf
    });

    fastify.post('/', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.CREATE_ORDER),
        validate(orderValidations.createOrder)
      ],
      handler: controller.createOrder
    });

    fastify.patch('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_ORDER),
        validate(orderValidations.orderIdParams, 'params'),
        validate(orderValidations.updateOrder, 'body')
      ],
      handler: controller.updateOrder
    });

    fastify.patch('/:id/status', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_ORDER_STATUS),
        validate(orderValidations.orderIdParams, 'params'),
        validate(orderValidations.updateOrderStatus, 'body')
      ],
      handler: controller.updateOrderStatus
    });

    fastify.delete('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.DELETE_ORDER),
        validate(orderValidations.orderIdParams, 'params')
      ],
      handler: controller.deleteOrder
    });
  };
}
