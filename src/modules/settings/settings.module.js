import { SettingsRepository } from './infrastructure/settings.repository.js';

import { GetOrganizationSettingsQuery } from './application/commands/get-organization-settings.query.js';
import { UpdateOrganizationSettingsCommand } from './application/commands/update-organization-settings.command.js';
import { GetUsersQuery } from './application/commands/get-users.query.js';
import { CreateUserCommand } from './application/commands/create-user.command.js';
import { UpdateUserCommand } from './application/commands/update-user.command.js';
import { DeleteUserCommand } from './application/commands/delete-user.command.js';
import { UpdateUserStatusCommand } from './application/commands/update-user-status.command.js';
import { ResendUserInvitationCommand } from './application/commands/resend-user-invitation.command.js';
import { GetUserRolesQuery } from './application/commands/get-user-roles.query.js';
import { GetUserDepartmentsQuery } from './application/commands/get-user-departments.query.js';

import { SettingsController } from './interface/settings.controller.js';
import { createSettingsRouter } from './interface/settings.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import { sessionAdapter } from '../../shared/infrastructure/auth/session.adapter.js';

import { createCognitoAdminProvider } from '../auth/infrastructure/cognito-identity.provider.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';

export function createSettingsModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });
  const cognitoAdmin = createCognitoAdminProvider();

  const settingsRepo = new SettingsRepository({
    prisma
  });

  // ── Application ──────────────────────────────────────────────────────────
  const getOrganizationSettingsQuery = new GetOrganizationSettingsQuery({ settingsRepo });
  const updateOrganizationSettingsCommand = new UpdateOrganizationSettingsCommand({
    settingsRepo,
    unitOfWork,
    eventBus
  });
  const getUsersQuery = new GetUsersQuery({ settingsRepo });
  const createUserCommand = new CreateUserCommand({
    settingsRepo,
    unitOfWork,
    cognitoInvite: cognitoAdmin.inviteUser,
    cognitoDeleteUnverified: cognitoAdmin.deleteUnverifiedBySub,
    cognitoFindByEmail: cognitoAdmin.findUserByEmail,
    redisClient,
    eventBus
  });
  const updateUserCommand = new UpdateUserCommand({
    settingsRepo,
    unitOfWork,
    eventBus,
    sessionAdapter,
    cognitoChangePassword: cognitoAdmin.changePassword
  });
  const deleteUserCommand = new DeleteUserCommand({
    settingsRepo,
    unitOfWork,
    cognitoDeleteUser: cognitoAdmin.deleteUnverifiedBySub,
    eventBus
  });
  const updateUserStatusCommand = new UpdateUserStatusCommand({ settingsRepo, unitOfWork, eventBus });
  const resendUserInvitationCommand = new ResendUserInvitationCommand({
    settingsRepo,
    unitOfWork,
    cognitoDeleteUser: cognitoAdmin.deleteUnverifiedBySub,
    cognitoInvite: cognitoAdmin.inviteUser,
    cognitoFindByEmail: cognitoAdmin.findUserByEmail,
    redisClient,
    eventBus
  });
  const getUserRolesQuery = new GetUserRolesQuery({ settingsRepo });
  const getUserDepartmentsQuery = new GetUserDepartmentsQuery();

  // ── Interface ────────────────────────────────────────────────────────────
  const controller = new SettingsController({
    getOrganizationSettingsQuery,
    updateOrganizationSettingsCommand,
    getUsersQuery,
    createUserCommand,
    updateUserCommand,
    deleteUserCommand,
    updateUserStatusCommand,
    resendUserInvitationCommand,
    getUserRolesQuery,
    getUserDepartmentsQuery,
    extractAccessToken: cognitoAdmin.extractAccessToken
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createSettingsRouter({ controller, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
