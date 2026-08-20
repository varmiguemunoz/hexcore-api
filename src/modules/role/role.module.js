import { RoleRepository, OrgUserRepository, UserRepository } from './infrastructure/role.repository.js';

import { GetAllRolesQuery } from './application/commands/get-all-roles.query.js';
import { CreateRoleCommand } from './application/commands/create-role.command.js';
import { GetRoleQuery } from './application/commands/get-role.query.js';
import { UpdateRoleCommand } from './application/commands/update-role.command.js';
import { AssignRoleToUserCommand } from './application/commands/assign-role-to-user.command.js';
import { DeleteRoleCommand } from './application/commands/delete-role.command.js';

import { RoleController } from './interface/role.controller.js';
import { createRoleRouter } from './interface/role.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission, hasRole } from '../../shared/middlewares/permission.middleware.js';
import { sessionAdapter } from '../../shared/infrastructure/auth/session.adapter.js';

export function createRoleModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────────
  const roleRepo = new RoleRepository({ prisma });
  const orgUserRepo = new OrgUserRepository({ prisma });
  const userRepo = new UserRepository({ prisma });

  // ── Application ──────────────────────────────────────────────────────────
  const getAllRolesQuery = new GetAllRolesQuery({ roleRepo, orgUserRepo });
  const createRoleCommand = new CreateRoleCommand({ roleRepo, eventBus });
  const getRoleQuery = new GetRoleQuery({ roleRepo, orgUserRepo });
  const updateRoleCommand = new UpdateRoleCommand({ roleRepo, eventBus });
  const deleteRoleCommand = new DeleteRoleCommand({ roleRepo, eventBus });

  const assignRoleToUserCommand = new AssignRoleToUserCommand({
    roleRepo,
    userRepo,
    orgUserRepo,
    eventBus,
    sessionAdapter
  });

  // ── Interface ────────────────────────────────────────────────────────────
  const controller = new RoleController({
    getAllRolesQuery,
    createRoleCommand,
    getRoleQuery,
    updateRoleCommand,
    assignRoleToUserCommand,
    deleteRoleCommand
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createRoleRouter({ controller, validateAuth, hasPermission, hasRole });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
