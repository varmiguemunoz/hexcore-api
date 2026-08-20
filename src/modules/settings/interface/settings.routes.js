import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { settingsValidations } from './settings.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createSettingsRouter({ controller, validateAuth, hasPermission }) {
  return async function settingsRoutes(fastify) {
    // ── Dropdown endpoints (placed first to avoid route conflicts) ───────

    // GET /users/roles — get user roles for dropdown
    fastify.get('/users/roles', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_USER_ROLES)],
      handler: controller.getUserRoles
    });

    // GET /users/departments — get user departments for dropdown
    fastify.get('/users/departments', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_USER_DEPARTMENTS)],
      handler: controller.getUserDepartments
    });

    // ── Organization settings ───────────────────────────────────────────────

    // GET /organization — get organization settings
    fastify.get('/organization', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_ORGANIZATION_SETTINGS)],
      handler: controller.getOrganizationSettings
    });

    // PATCH /organization — update organization settings
    fastify.patch('/organization', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_ORGANIZATION_SETTINGS),
        validate(settingsValidations.updateOrganizationSettings)
      ],
      handler: controller.updateOrganizationSettings
    });

    // ── User management ─────────────────────────────────────────────────────

    // GET /users — get users list for organization
    fastify.get('/users', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_USERS)],
      handler: controller.getUsers
    });

    // POST /users — create new user
    fastify.post('/users', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.CREATE_USER), validate(settingsValidations.createUser)],
      handler: controller.createUser
    });

    // PATCH /users/:id — update existing user
    fastify.patch('/users/:id', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.UPDATE_USER), validate(settingsValidations.updateUser)],
      handler: controller.updateUser
    });

    // DELETE /users/:id — soft delete user
    fastify.delete('/users/:id', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.DELETE_USER)],
      handler: controller.deleteUser
    });

    // PATCH /users/:id/status — update user status
    fastify.patch('/users/:id/status', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_USER_STATUS),
        validate(settingsValidations.updateUserStatus)
      ],
      handler: controller.updateUserStatus
    });

    // POST /users/:id/resend-invite — resend user invitation
    fastify.post('/users/:id/resend-invite', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.RESEND_USER_INVITATION)],
      handler: controller.resendUserInvitation
    });
  };
}
