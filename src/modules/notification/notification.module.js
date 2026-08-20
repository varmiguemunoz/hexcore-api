import { NotificationRepository } from './infrastructure/notification.repository.js';
import { CreateNotificationCommand } from './application/commands/create-notification.command.js';
import { GetNotificationsQuery } from './application/commands/get-notifications.query.js';
import { MarkAsReadCommand } from './application/commands/mark-as-read.command.js';
import { MarkAllAsReadCommand } from './application/commands/mark-all-as-read.command.js';
import { RegisterFCMTokenCommand } from './application/commands/register-fcm-token.command.js';
import { NotificationController } from './interface/notification.controller.js';
import { createNotificationRouter } from './interface/notification.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { emailService } from '../../shared/infrastructure/email/email.service.js';
import { SmsProducer } from '../../shared/infrastructure/queue/producers/sms.producer.js';
import { createSmsService } from '../../shared/infrastructure/sms/sms.service.js';
import { createNotificationDispatcher } from '../../shared/infrastructure/notification/notification.service.js';
import { InAppChannel } from '../../shared/infrastructure/notification/channels/in-app.channel.js';
import { EmailChannel } from '../../shared/infrastructure/notification/channels/email.channel.js';
import { SmsChannel } from '../../shared/infrastructure/notification/channels/sms.channel.js';
import { PushChannel } from '../../shared/infrastructure/notification/channels/push.channel.js';
import { A2pRegistrationEntity } from '../communications/domain/entities/a2p-registration.entity.js';

export function createNotificationModule({ prisma, redisClient, eventBus, verifyToken, getA2pRegistration }) {
  const unitOfWork = new UnitOfWork({ prisma });

  // ── Infrastructure ───────────────────────────────────────────────────
  const notificationRepo = new NotificationRepository({ prisma });

  // ── Application ──────────────────────────────────────────────────────
  const createNotificationCmd = new CreateNotificationCommand({ notificationRepo, unitOfWork });
  const getNotificationsCmd = new GetNotificationsQuery({ notificationRepo });
  const markAsReadCmd = new MarkAsReadCommand({ notificationRepo });
  const markAllAsReadCmd = new MarkAllAsReadCommand({ notificationRepo });
  const registerFCMTokenCmd = new RegisterFCMTokenCommand({ notificationRepo });

  // ── Notification Dispatcher ──────────────────────────────────────────
  const canSendSms = async (organizationId) => {
    let registration;
    try {
      registration = await getA2pRegistration(organizationId);
    } catch (err) {
      return { ok: false, reason: `A2P registration lookup failed: ${err.message}` };
    }
    try {
      A2pRegistrationEntity.assertCanAttemptSend(registration);
    } catch (err) {
      return { ok: false, reason: err.message };
    }
    return { ok: true, messagingServiceSid: registration.messagingServiceSid };
  };

  const getDndStatus = async (organizationId, phone) => {
    const contact = await prisma.communicationsContact.findFirst({
      where: { organizationId, phone },
      select: { dndSms: true }
    });
    return contact?.dndSms ?? false;
  };

  const smsService = createSmsService({ smsQueue: new SmsProducer(), canSendSms, getDndStatus });

  createNotificationDispatcher()
    .addChannel(new InAppChannel({ createNotificationCmd }))
    .addChannel(new EmailChannel({ emailService }))
    .addChannel(new SmsChannel({ smsService }))
    .addChannel(new PushChannel())
    .registerOn(eventBus);

  // ── Interface ────────────────────────────────────────────────────────
  const controller = new NotificationController({
    getNotificationsCmd,
    markAsReadCmd,
    markAllAsReadCmd,
    registerFCMTokenCmd
  });
  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createNotificationRouter({ controller, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin, createNotificationCmd };
}
