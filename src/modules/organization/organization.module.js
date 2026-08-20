import { OrganizationRepository } from './infrastructure/organization.repository.js';
import { CreateOrganizationCommand } from './application/commands/create-organization.command.js';
import { UpdateOrganizationCommand } from './application/commands/update-organization.command.js';
import { DeleteOrganizationCommand } from './application/commands/delete-organization.command.js';
import { GetOrganizationSenderIdentityQuery } from './application/commands/get-organization-sender-identity.query.js';
import { OrganizationController } from './interface/organization.controller.js';
import { createOrganizationRouter } from './interface/organization.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission, hasRole } from '../../shared/middlewares/permission.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';

export function createOrganizationModule({ prisma, redisClient, eventBus, verifyToken }) {
  const unitOfWork = new UnitOfWork({ prisma });

  // ── Infrastructure ───────────────────────────────────────────────────────
  const organizationRepo = new OrganizationRepository({
    prisma
  });

  // ── Application ──────────────────────────────────────────────────────────
  const createOrganizationCommand = new CreateOrganizationCommand({
    organizationRepo,
    redisClient,
    eventBus,
    unitOfWork
  });

  const updateOrganizationCommand = new UpdateOrganizationCommand({
    organizationRepo,
    eventBus
  });

  const deleteOrganizationCommand = new DeleteOrganizationCommand({
    organizationRepo,
    eventBus
  });

  const getOrganizationSenderIdentityQuery = new GetOrganizationSenderIdentityQuery({
    organizationRepo
  });

  // ── Interface ────────────────────────────────────────────────────────────
  const controller = new OrganizationController({
    createOrganizationCommand,
    updateOrganizationCommand,
    deleteOrganizationCommand
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });

  const router = createOrganizationRouter({ controller, validateAuth, hasPermission, hasRole });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin, getOrganizationSenderIdentityQuery };
}
