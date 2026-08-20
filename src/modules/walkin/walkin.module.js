import { WalkinQueueRepository } from './infrastructure/walkin-queue.repository.js';
import { WalkinDeviceRepository } from './infrastructure/walkin-device.repository.js';
import { WalkinActivityRepository } from './infrastructure/walkin-activity.repository.js';

import { CheckInWalkinCommand } from './application/commands/check-in-walkin.command.js';
import { GetWalkinQueueQuery } from './application/commands/get-walkin-queue.query.js';
import { CallWalkinCommand } from './application/commands/call-walkin.command.js';
import { CompleteWalkinCommand } from './application/commands/complete-walkin.command.js';
import { CancelWalkinCommand } from './application/commands/cancel-walkin.command.js';
import { NoShowWalkinCommand } from './application/commands/no-show-walkin.command.js';
import { AssignPatientCommand } from './application/commands/assign-patient.command.js';
import { CreateLeadFromWalkinCommand } from './application/commands/create-lead-from-walkin.command.js';
import { CreateWalkinDeviceCommand } from './application/commands/create-walkin-device.command.js';
import { RevokeWalkinDeviceCommand } from './application/commands/revoke-walkin-device.command.js';
import { GetWalkinDevicesQuery } from './application/commands/get-walkin-devices.query.js';

import { WalkinController } from './interface/walkin.controller.js';
import { createWalkinRouter, createWalkinDeviceRouter } from './interface/walkin.routes.js';

import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import {
  createWalkinTokenMiddleware,
  createDualAuthForWalkinQueue
} from '../../shared/middlewares/walkin-token.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';

export function createWalkinModule({ prisma, redisClient, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });
  const walkinQueueRepo = new WalkinQueueRepository({ prisma });
  const walkinDeviceRepo = new WalkinDeviceRepository({ prisma });
  const walkinActivityRepo = new WalkinActivityRepository({ prisma });

  // ── Application ──────────────────────────────────────────────────────
  const checkInCmd = new CheckInWalkinCommand({ walkinQueueRepo, walkinActivityRepo });
  const getQueueQuery = new GetWalkinQueueQuery({ walkinQueueRepo });
  const callCmd = new CallWalkinCommand({ walkinQueueRepo, walkinActivityRepo });
  const completeCmd = new CompleteWalkinCommand({ walkinQueueRepo, walkinActivityRepo });
  const cancelCmd = new CancelWalkinCommand({ walkinQueueRepo, walkinActivityRepo });
  const noShowCmd = new NoShowWalkinCommand({ walkinQueueRepo, walkinActivityRepo });
  const assignPatientCmd = new AssignPatientCommand({ walkinQueueRepo, walkinActivityRepo, prisma });
  const createLeadCmd = new CreateLeadFromWalkinCommand({ unitOfWork, prisma });
  const createDeviceCmd = new CreateWalkinDeviceCommand({ walkinDeviceRepo, walkinQueueRepo, walkinActivityRepo });
  const revokeDeviceCmd = new RevokeWalkinDeviceCommand({ walkinDeviceRepo, walkinActivityRepo });
  const getDevicesQuery = new GetWalkinDevicesQuery({ walkinDeviceRepo });

  // ── Interface ────────────────────────────────────────────────────────
  const controller = new WalkinController({
    checkInCmd,
    getQueueQuery,
    callCmd,
    completeCmd,
    cancelCmd,
    noShowCmd,
    assignPatientCmd,
    createLeadCmd,
    createDeviceCmd,
    revokeDeviceCmd,
    getDevicesQuery,
    // Repo needed for staff-token scope assertion in entry-action handlers.
    walkinQueueRepo
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const validateWalkinToken = createWalkinTokenMiddleware({ prisma });
  const createDualAuth = ({ permission }) =>
    createDualAuthForWalkinQueue({ prisma, validateAuth, hasPermission, permission });

  const queueRouter = createWalkinRouter({
    controller,
    validateAuth,
    validateWalkinToken,
    hasPermission,
    createDualAuth
  });
  const deviceRouter = createWalkinDeviceRouter({ controller, validateAuth, hasPermission });

  return {
    queuePlugin: async (fastify) => {
      await fastify.register(queueRouter);
    },
    devicePlugin: async (fastify) => {
      await fastify.register(deviceRouter);
    }
  };
}
