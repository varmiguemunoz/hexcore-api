import { EmailAuditRepository } from './infrastructure/email-audit.repository.js';
import { RecordOrderEmailCommand } from './application/commands/record-order-email.command.js';
import { RecordNotificationEmailCommand } from './application/commands/record-notification-email.command.js';
import { UpdateEmailDeliveryStatusCommand } from './application/commands/update-email-delivery-status.command.js';
import { RecordEmailOpenedCommand } from './application/commands/record-email-opened.command.js';
import { ProcessPauboxWebhookEventCommand } from './application/commands/process-paubox-webhook-event.command.js';
import { PauboxWebhookController } from './interface/paubox-webhook.controller.js';
import { createPauboxWebhookRouter } from './interface/paubox-webhook.routes.js';
import { createValidatePauboxWebhookSecret } from './interface/paubox-webhook.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { logger } from '../../shared/infrastructure/logging/logger.js';

export function createEmailAuditModule({ prisma }) {
  const unitOfWork = new UnitOfWork({ prisma });
  const appLogger = logger.child({ module: 'email-audit' });

  const emailAuditRepo = new EmailAuditRepository({ prisma });

  const recordOrderEmailCmd = new RecordOrderEmailCommand({ emailAuditRepo, unitOfWork });
  const recordNotificationEmailCmd = new RecordNotificationEmailCommand({ emailAuditRepo, unitOfWork });
  const updateEmailDeliveryStatusCmd = new UpdateEmailDeliveryStatusCommand({ emailAuditRepo, unitOfWork });
  const recordEmailOpenedCmd = new RecordEmailOpenedCommand({ emailAuditRepo, unitOfWork });
  const processPauboxWebhookEventCmd = new ProcessPauboxWebhookEventCommand({
    updateEmailDeliveryStatusCmd,
    recordEmailOpenedCmd,
    appLogger
  });

  const controller = new PauboxWebhookController({ processPauboxWebhookEventCmd, appLogger });
  const validatePauboxWebhookSecret = createValidatePauboxWebhookSecret();
  const router = createPauboxWebhookRouter({ controller, validatePauboxWebhookSecret });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { recordOrderEmailCmd, recordNotificationEmailCmd, updateEmailDeliveryStatusCmd, recordEmailOpenedCmd, plugin };
}
