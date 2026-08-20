import { PermissionRepository } from './infrastructure/permission.repository.js';
import { GetAllPermissionsQuery } from './application/commands/get-all-permissions.query.js';
import { GetRolePermissionsQuery } from './application/commands/get-role-permissions.query.js';
import { AssignPermissionsToRoleCommand } from './application/commands/assign-permissions-to-role.command.js';
import { RevokePermissionsFromRoleCommand } from './application/commands/revoke-permissions-from-role.command.js';
import { CheckRoleResourceAccessCommand } from './application/commands/check-role-resource-access.command.js';
import { PermissionController } from './interface/permission.controller.js';
import { createPermissionRouter } from './interface/permission.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission, hasRole } from '../../shared/middlewares/permission.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { sessionAdapter } from '../../shared/infrastructure/auth/session.adapter.js';

export function createPermissionModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });

  const permissionRepo = new PermissionRepository({
    prisma
  });

  // ── Application ──────────────────────────────────────────────────────────
  const getAllPermissionsQuery = new GetAllPermissionsQuery({
    permissionRepo
  });

  const getRolePermissionsQuery = new GetRolePermissionsQuery({
    permissionRepo
  });

  const assignPermissionsToRoleCommand = new AssignPermissionsToRoleCommand({
    permissionRepo,
    eventBus,
    unitOfWork,
    sessionAdapter
  });

  const revokePermissionsFromRoleCommand = new RevokePermissionsFromRoleCommand({
    permissionRepo,
    eventBus,
    unitOfWork,
    sessionAdapter
  });

  const checkRoleResourceAccessCommand = new CheckRoleResourceAccessCommand({
    permissionRepo
  });

  // ── Interface ────────────────────────────────────────────────────────────
  const controller = new PermissionController({
    getAllPermissionsQuery,
    getRolePermissionsQuery,
    assignPermissionsToRoleCommand,
    revokePermissionsFromRoleCommand,
    checkRoleResourceAccessCommand
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });

  const router = createPermissionRouter({ controller, validateAuth, hasPermission, hasRole });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
