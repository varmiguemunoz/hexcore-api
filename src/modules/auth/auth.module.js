// Infrastructure
import { PermissionRepository } from '../permission/infrastructure/permission.repository.js';
import { RoleRepository } from '../role/infrastructure/role.repository.js';
import { OrganizationRepository } from '../organization/infrastructure/organization.repository.js';

import { AuthRepository } from './infrastructure/auth.repository.js';
import { createCognitoIdentityProvider } from './infrastructure/cognito-identity.provider.js';
import { mfaAdapter } from './infrastructure/mfa.adapter.js';
import { MfaChallengeAdapter } from './infrastructure/mfa-challenge.adapter.js';

// Application
import { RegisterCommand } from './application/commands/register.command.js';
import { LoginCommand } from './application/commands/login.command.js';
import { ForgotPasswordCommand } from './application/commands/forgot-password.command.js';
import { SendTokenCommand } from './application/commands/send-token.command.js';
import { VerifyTokenCommand } from './application/commands/verify-token.command.js';
import { ResetPasswordCommand } from './application/commands/reset-password.command.js';
import { LogoutCommand } from './application/commands/logout.command.js';
import { VerifySessionCommand } from './application/commands/verify-session.command.js';
import { VerifyInviteTokenCommand } from './application/commands/verify-invite-token.command.js';
import { AcceptInviteCommand } from './application/commands/accept-invite.command.js';
import { ResendVerificationCodeCommand } from './application/commands/resend-verification-code.command.js';
import { ResendForgotPasswordCodeCommand } from './application/commands/resend-forgot-password-code.command.js';
import { CompanySetupCommand } from './application/commands/company-setup.command.js';
import { RefreshSessionCommand } from './application/commands/refresh-session.command.js';
import { VerifyMfaChallengeCommand } from './application/commands/verify-mfa-challenge.command.js';
import { SetupMfaEnrollmentCommand } from './application/commands/setup-mfa-enrollment.command.js';
import { VerifyMfaEnrollmentCommand } from './application/commands/verify-mfa-enrollment.command.js';

// Interface
import { AuthController } from './interface/auth.controller.js';
import { createAuthRouter } from './interface/auth.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { sessionAdapter } from '../../shared/infrastructure/auth/session.adapter.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { logger, safeError } from '../../shared/infrastructure/logging/logger.js';

export function createAuthModule({ prisma, eventBus, redisClient, verifyToken }) {
  const unitOfWork = new UnitOfWork({ prisma });
  const appLogger = logger.child({ module: 'company-setup' });

  // ── Infrastructure ───────────────────────────────────────────────────────
  const authRepository = new AuthRepository({ prisma });
  const organizationRepository = new OrganizationRepository({ prisma });
  const permissionRepository = new PermissionRepository({ prisma });
  const roleRepository = new RoleRepository({ prisma });
  const mfaChallengeAdapter = new MfaChallengeAdapter({ redisClient });

  const identityProvider = createCognitoIdentityProvider();

  // ── Application ──────────────────────────────────────────────────────────
  const registerCommand = new RegisterCommand({
    authRepository,
    eventBus,
    identityProvider,
    unitOfWork
  });

  const loginCommand = new LoginCommand({
    authRepository,
    organizationRepository,
    roleRepository,
    permissionRepository,
    identityProvider,
    sessionAdapter,
    mfaChallengeAdapter,
    unitOfWork,
    eventBus
  });

  const forgotPasswordCommand = new ForgotPasswordCommand({ authRepository, identityProvider, unitOfWork, eventBus });
  const sendTokenCommand = new SendTokenCommand({ authRepository, identityProvider, eventBus });
  const verifyTokenCommand = new VerifyTokenCommand({ authRepository, identityProvider, eventBus });
  const resetPasswordCommand = new ResetPasswordCommand({ authRepository, identityProvider, eventBus });
  const logoutCommand = new LogoutCommand({ sessionAdapter, identityProvider, eventBus });
  const verifySessionCommand = new VerifySessionCommand({ authRepository });
  const verifyInviteTokenCommand = new VerifyInviteTokenCommand({ authRepository, identityProvider, redisClient });
  const acceptInviteCommand = new AcceptInviteCommand({
    authRepository,
    identityProvider,
    redisClient,
    eventBus,
    unitOfWork
  });
  const resendVerificationCodeCommand = new ResendVerificationCodeCommand({ authRepository, identityProvider });
  const resendForgotPasswordCodeCommand = new ResendForgotPasswordCodeCommand({
    authRepository,
    identityProvider
  });
  const companySetupCommand = new CompanySetupCommand({
    authRepository,
    organizationRepository,
    roleRepository,
    permissionRepository,
    identityProvider,
    appLogger,
    toSafeError: safeError,
    eventBus,
    unitOfWork
  });
  const refreshSessionCommand = new RefreshSessionCommand({ sessionAdapter, authRepository, identityProvider });

  const verifyMfaChallengeCommand = new VerifyMfaChallengeCommand({
    authRepository,
    mfaAdapter,
    mfaChallengeAdapter,
    sessionAdapter,
    eventBus
  });

  const setupMfaEnrollmentCommand = new SetupMfaEnrollmentCommand({
    authRepository,
    mfaAdapter,
    mfaChallengeAdapter
  });

  const verifyMfaEnrollmentCommand = new VerifyMfaEnrollmentCommand({
    authRepository,
    mfaAdapter,
    mfaChallengeAdapter,
    sessionAdapter,
    eventBus
  });

  // ── Interface ────────────────────────────────────────────────────────────
  const controller = new AuthController({
    registerCommand,
    loginCommand,
    forgotPasswordCommand,
    sendTokenCommand,
    verifyTokenCommand,
    resetPasswordCommand,
    logoutCommand,
    verifySessionCommand,
    verifyInviteTokenCommand,
    acceptInviteCommand,
    resendVerificationCodeCommand,
    resendForgotPasswordCodeCommand,
    companySetupCommand,
    refreshSessionCommand,
    verifyMfaChallengeCommand,
    setupMfaEnrollmentCommand,
    verifyMfaEnrollmentCommand
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createAuthRouter({ controller, validateAuth });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
