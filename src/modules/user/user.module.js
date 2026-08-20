import { UserRepository } from './infrastructure/user.repository.js';
import { sessionAdapter } from '../../shared/infrastructure/auth/session.adapter.js';
import { createCognitoIdentityProvider } from '../auth/infrastructure/cognito-identity.provider.js';
import { uploadToS3, deleteFromS3 } from '../../shared/infrastructure/storage/upload.service.js';
import { emailVerificationTemplate } from '../../shared/infrastructure/email/templates/email/index.js';
import { ENV } from '../../shared/infrastructure/config/env.js';
import { logger, safeError } from '../../shared/infrastructure/logging/logger.js';
import { EmailProducer } from '../../shared/infrastructure/queue/producers/email.producer.js';

import { SendMagicLinkCommand } from './application/commands/send-magic-link.command.js';
import { VerifyMagicLinkCommand } from './application/commands/verify-magic-link.command.js';
import { SelectOrganizationCommand } from './application/commands/select-organization.command.js';
import { LogoutCommand } from './application/commands/logout.command.js';
import { SetUpProfileImgCommand } from './application/commands/set-up-profile-img.command.js';
import { GetUserByIdQuery } from './application/commands/get-user-by-id.query.js';

import { UserController } from './interface/user.controller.js';
import { createUserRouter } from './interface/user.routes.js';

import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';

export function createUserModule({ prisma, eventBus, redisClient, verifyToken }) {
  const profileImgLogger = logger.child({ module: 'set-up-profile-img' });
  const userRepository = new UserRepository({ prisma });
  const emailQueue = new EmailProducer();

  const sendMagicLinkCmd = new SendMagicLinkCommand({
    userRepository,
    redisClient,
    emailQueue,
    buildEmailVerificationTemplate: emailVerificationTemplate,
    appEnv: ENV.APP_ENV || ENV.STAGE,
    eventBus
  });
  const verifyMagicLinkCmd = new VerifyMagicLinkCommand({ userRepository, sessionAdapter, redisClient, eventBus });
  const selectOrganizationCmd = new SelectOrganizationCommand({ userRepository, redisClient });
  const identityProvider = createCognitoIdentityProvider();
  const logoutCmd = new LogoutCommand({ sessionAdapter, identityProvider });
  const setUpProfileImgCmd = new SetUpProfileImgCommand({
    userRepository,
    uploadToS3,
    deleteFromS3,
    appLogger: profileImgLogger,
    toSafeError: safeError
  });
  const getUserByIdCmd = new GetUserByIdQuery({ userRepository });

  const controller = new UserController({
    sendMagicLinkCmd,
    verifyMagicLinkCmd,
    selectOrganizationCmd,
    logoutCmd,
    setUpProfileImgCmd,
    getUserByIdCmd
  });
  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createUserRouter({ controller, validateAuth });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
