import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { userValidations } from './user.validation.js';

export function createUserRouter({ controller, validateAuth }) {
  return async function userRoutes(fastify) {
    fastify.get('/me', {
      preHandler: validateAuth,
      handler: controller.getUserById
    });

    fastify.post('/email/magic-link', {
      preHandler: validate(userValidations.sendMagicLink, 'body'),
      handler: controller.sendMagicLink
    });

    fastify.get('/email/magic-link/verify', {
      preHandler: validate(userValidations.verifyMagicLink, 'query'),
      handler: controller.verifyMagicLink
    });

    fastify.delete('/logout', {
      preHandler: validateAuth,
      handler: controller.logout
    });

    fastify.post('/select-organization', {
      preHandler: [validateAuth, validate(userValidations.selectOrganization, 'body')],
      handler: controller.selectOrganization
    });

    fastify.post('/profile-img', {
      preHandler: [validateAuth],
      handler: controller.setUpProfileImg
    });
  };
}
