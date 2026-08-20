import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { organizationValidations } from './organization.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createOrganizationRouter({ controller, validateAuth, hasPermission, hasRole }) {
  return async function organizationRoutes(fastify) {
    fastify.post('/', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.CREATE_ORGANIZATION),
        validate(organizationValidations.create)
      ],
      handler: controller.create
    });

    fastify.patch('/', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_ORGANIZATION),
        validate(organizationValidations.update)
      ],
      handler: controller.update
    });

    fastify.delete('/:organizationId', {
      preHandler: [
        validateAuth,
        hasRole('owner'),
        hasPermission(PERMISSIONS.DELETE_ORGANIZATION),
        validate(organizationValidations.deleteParams, 'params')
      ],
      handler: controller.delete
    });
  };
}
