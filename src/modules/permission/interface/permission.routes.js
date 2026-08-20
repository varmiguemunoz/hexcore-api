import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { permissionValidations } from './permission.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createPermissionRouter({ controller, validateAuth, hasPermission, hasRole }) {
  return async function permissionRoutes(fastify) {
    // GET / — get all available permissions
    fastify.get('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_PERMISSIONS)],
      handler: controller.getAll
    });

    // GET /role/:roleId — get permissions for a specific role
    fastify.get('/role/:roleId', {
      preHandler: [
        validateAuth,
        hasPermission([PERMISSIONS.VIEW_PERMISSIONS, PERMISSIONS.VIEW_ROLE]),
        validate(permissionValidations.roleIdParams, 'params')
      ],
      handler: controller.getByRole
    });

    // POST /assign — assign permissions to a role
    fastify.post('/assign', {
      preHandler: [
        validateAuth,
        hasRole('owner'),
        hasPermission(PERMISSIONS.ASSIGN_PERMISSION),
        validate(permissionValidations.assignPermissions)
      ],
      handler: controller.assign
    });

    // DELETE /revoke — revoke permissions from a role
    fastify.delete('/revoke', {
      preHandler: [
        validateAuth,
        hasRole('owner'),
        hasPermission(PERMISSIONS.REVOKE_PERMISSION),
        validate(permissionValidations.revokePermissions)
      ],
      handler: controller.revoke
    });

    // GET /check-access — check role access for a resource
    fastify.get('/check-access', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_PERMISSIONS),
        validate(permissionValidations.checkAccess)
      ],
      handler: controller.checkAccess
    });
  };
}
