import { OrderRepository } from './infrastructure/order.repository.js';
import { GetAllOrdersQuery } from './application/commands/get-all-orders.query.js';
import { GetOrderByIdQuery } from './application/commands/get-order-by-id.query.js';
import { CreateOrderCommand } from './application/commands/create-order.command.js';
import { UpdateOrderCommand } from './application/commands/update-order.command.js';
import { UpdateOrderStatusCommand } from './application/commands/update-order-status.command.js';
import { DeleteOrderCommand } from './application/commands/delete-order.command.js';
import { OrderController } from './interface/order.controller.js';
import { createOrderRouter } from './interface/order.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { generateOrderPdf } from '../../shared/infrastructure/pdf/order.renderer.js';

export function createOrderModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });
  const orderRepo = new OrderRepository({ prisma });
  const pdfService = { generateOrderPdf };

  // ── Application ──────────────────────────────────────────────────────
  const getAllOrdersCmd = new GetAllOrdersQuery({ orderRepo });
  const getOrderByIdCmd = new GetOrderByIdQuery({ orderRepo });
  const createOrderCmd = new CreateOrderCommand({ orderRepo, unitOfWork, eventBus });
  const updateOrderCmd = new UpdateOrderCommand({ orderRepo, unitOfWork, eventBus });
  const updateOrderStatusCmd = new UpdateOrderStatusCommand({ orderRepo, unitOfWork, eventBus });
  const deleteOrderCmd = new DeleteOrderCommand({ orderRepo, unitOfWork, eventBus });

  // ── Interface ────────────────────────────────────────────────────────
  const controller = new OrderController({
    getAllOrdersCmd,
    getOrderByIdCmd,
    createOrderCmd,
    updateOrderCmd,
    updateOrderStatusCmd,
    deleteOrderCmd,
    pdfService
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createOrderRouter({ controller, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
