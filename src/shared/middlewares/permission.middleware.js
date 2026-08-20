import { ForbiddenError } from '../errors/app.error.js';
import { normalizeRoleKey } from '../constants/rbac.roles.js';

/**
 * @example
 * // Multiple permissions - user needs ANY ONE (OR logic)
 * router.post('/', validateAuth, hasPermission(['update_org', 'admin']), controller.create);
 */
export const hasPermission = (requiredPermissions) => async (request, _reply) => {
  const required = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];
  const userPermissions = request.redisData?.permissions ?? [];

  const hasAccess = required.some((permission) => userPermissions.includes(permission));
  if (!hasAccess) {
    throw new ForbiddenError("You don't have permission to perform this action");
  }
};

export const hasRole = (requiredRoles) => async (request, _reply) => {
  const allowedRoles = (Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles]).map((role) =>
    normalizeRoleKey(role)
  );

  const currentRole = normalizeRoleKey(request.redisData?.roleKey || request.redisData?.role);
  if (!currentRole || !allowedRoles.includes(currentRole)) {
    throw new ForbiddenError("You don't have the required role to perform this action");
  }
};
