import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { roleValidations } from './role.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createRoleRouter({ controller, validateAuth, hasPermission, hasRole }) {
  return async function roleRoutes(fastify) {
    // GET / — get all roles for the organization
    fastify.get('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_ROLES)],
      handler: controller.getAll
    });

    // POST / — create a new role
    fastify.post('/', {
      preHandler: [
        validateAuth,
        hasRole('owner'),
        hasPermission(PERMISSIONS.CREATE_ROLE),
        validate(roleValidations.createRole)
      ],
      handler: controller.create
    });

    // GET /:roleId — get role by ID
    fastify.get('/:roleId', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_ROLE),
        validate(roleValidations.roleIdParams, 'params')
      ],
      handler: controller.getOne
    });

    // PATCH /:roleId — update role
    fastify.patch('/:roleId', {
      preHandler: [
        validateAuth,
        hasRole('owner'),
        hasPermission(PERMISSIONS.UPDATE_ROLE),
        validate(roleValidations.updateRole)
      ],
      handler: controller.update
    });

    // POST /assign-user — assign or update user role
    fastify.post('/assign-user', {
      preHandler: [
        validateAuth,
        hasRole('owner'),
        hasPermission(PERMISSIONS.UPDATE_ORGANIZATION_USER_ROLE),
        validate(roleValidations.assignRoleToUser)
      ],
      handler: controller.assignToUser
    });

    // DELETE /:roleId — soft delete role
    fastify.delete('/:roleId', {
      preHandler: [
        validateAuth,
        hasRole('owner'),
        hasPermission(PERMISSIONS.DELETE_ROLE),
        validate(roleValidations.roleIdParams, 'params')
      ],
      handler: controller.remove
    });
  };
}
