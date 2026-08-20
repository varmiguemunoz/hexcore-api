import jwt from 'jsonwebtoken';
import { ENV } from '../infrastructure/config/env.js';
import { InternalServerError, UnauthorizedError } from '../errors/app.error.js';
import { getAllPermissionKeys } from '../constants/rbac.role-permission-bundles.js';

export function createAuthMiddleware({ redisClient, verifyToken }) {
  if (typeof verifyToken !== 'function') {
    throw new InternalServerError('Auth middleware misconfigured: verifyToken must be a function');
  }

  return async (request, _reply) => {
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedError('Login required');
    }

    const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;

    if (ENV.APP_ENV === 'local' && ENV.SUPER_ADMIN_TOKEN && token === ENV.SUPER_ADMIN_TOKEN) {
      request.redisData = {
        key: 'super-admin-bypass',
        userId: ENV.SUPER_ADMIN_USER_ID,
        organizationId: ENV.SUPER_ADMIN_ORG_ID,
        roleId: null,
        roleKey: 'owner',
        roleLabel: 'owner',
        permissions: getAllPermissionKeys(),
        cognitoUser: null
      };
      return;
    }

    let decoded;
    try {
      decoded = jwt.verify(token, ENV.JWT_SECRET_KEY);
    } catch {
      throw new UnauthorizedError('Login required');
    }

    const redisRaw = await redisClient.get(decoded.key);
    if (!redisRaw) {
      throw new UnauthorizedError('Login required');
    }

    const redisData = JSON.parse(redisRaw);

    const cognitoUser = redisData.cognitoUser;
    try {
      await verifyToken(cognitoUser);
    } catch {
      throw new UnauthorizedError('Login required');
    }

    request.redisData = { ...redisData, key: decoded.key };
  };
}
