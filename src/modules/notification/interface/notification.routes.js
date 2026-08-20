import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { notificationValidations } from './notification.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createNotificationRouter({ controller, validateAuth, hasPermission }) {
  return async function notificationRoutes(fastify) {
    // Mark all as read (before parameterized routes)
    fastify.put('/mark-all-read', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.UPDATE_NOTIFICATIONS)],
      handler: controller.markAllAsRead
    });

    // Get notifications for logged-in user
    fastify.get('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_NOTIFICATIONS)],
      handler: controller.getNotifications
    });

    // Mark notification as read
    fastify.put('/:notificationId/read', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_NOTIFICATIONS),
        validate(notificationValidations.notificationIdParam)
      ],
      handler: controller.markAsRead
    });

    // Register or update FCM token
    fastify.post('/register-token', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.REGISTER_NOTIFICATION_TOKEN),
        validate(notificationValidations.registerToken)
      ],
      handler: controller.registerFCMToken
    });
  };
}
