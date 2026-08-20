import crypto from 'crypto';
import { ForbiddenError, UnauthorizedError } from '../errors/app.error.js';

const KIOSK_HEADER_NAME = 'x-walkin-token';
const STAFF_HEADER_NAME = 'x-walkin-staff-token';

export function hashWalkinToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

/**
 * Look up a walkin device by raw token. Returns the device shape used by middlewares.
 * Throws UnauthorizedError if not found / revoked / org inactive.
 */
async function resolveWalkinDevice(prisma, rawToken) {
  if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 16) {
    throw new UnauthorizedError('Walk-in device not authorised');
  }

  const tokenHash = hashWalkinToken(rawToken.trim());

  const device = await prisma.walkinDevice.findFirst({
    where: { tokenHash, revokedAt: null },
    select: {
      id: true,
      organizationId: true,
      clinicLocationId: true,
      label: true,
      role: true,
      organization: { select: { id: true, featureToggles: true, deletedAt: true, active: true } }
    }
  });

  if (!device) {
    throw new UnauthorizedError('Walk-in device not authorised');
  }

  if (!device.organization?.active || device.organization?.deletedAt) {
    throw new UnauthorizedError('Walk-in device not authorised');
  }

  // Touch lastSeenAt without blocking the request
  prisma.walkinDevice.update({ where: { id: device.id }, data: { lastSeenAt: new Date() } }).catch(() => {});

  return {
    id: device.id,
    organizationId: device.organizationId,
    clinicLocationId: device.clinicLocationId,
    label: device.label,
    role: device.role,
    featureToggles: device.organization.featureToggles || {}
  };
}

/**
 * Validates a KIOSK device token (X-Walkin-Token). Used by POST /walkin/check-in.
 * Accepts kiosk role only — staff tokens are not allowed to call the kiosk endpoint
 * (a staff link shouldn't double as a public check-in source).
 */
export function createWalkinTokenMiddleware({ prisma }) {
  return async (request, _reply) => {
    const headerValue = request.headers[KIOSK_HEADER_NAME];
    const rawToken = Array.isArray(headerValue) ? headerValue[0] : headerValue;
    const device = await resolveWalkinDevice(prisma, rawToken);

    if (device.role !== 'kiosk') {
      throw new ForbiddenError('This token is not allowed for kiosk check-in');
    }

    request.walkinDevice = device;
  };
}

/**
 * Validates a STAFF device token (X-Walkin-Staff-Token). Used by queue/action endpoints.
 * Accepts staff role only. The location and org are auto-scoped from the device.
 */
export function createWalkinStaffTokenMiddleware({ prisma }) {
  return async (request, _reply) => {
    const headerValue = request.headers[STAFF_HEADER_NAME];
    const rawToken = Array.isArray(headerValue) ? headerValue[0] : headerValue;
    const device = await resolveWalkinDevice(prisma, rawToken);

    if (device.role !== 'staff') {
      throw new ForbiddenError('This token is not allowed for staff queue access');
    }

    request.walkinDevice = device;
    // Mirror the shape consumers of validateAuth expect, so route handlers can read
    // organizationId/clinicLocationId from a single place regardless of auth mode.
    request.redisData = {
      ...(request.redisData || {}),
      userId: null,
      organizationId: device.organizationId,
      clinicLocationId: device.clinicLocationId,
      authMode: 'walkin-staff-token'
    };
  };
}

/**
 * Combined preHandler that accepts EITHER a JWT login OR a staff walkin token.
 * If the staff header is present, validates as staff token (no login required).
 * Otherwise falls through to the supplied validateAuth (+ optional hasPermission) middlewares.
 */
export function createDualAuthForWalkinQueue({ prisma, validateAuth, hasPermission, permission }) {
  const staffMw = createWalkinStaffTokenMiddleware({ prisma });
  return async (request, reply) => {
    if (request.headers[STAFF_HEADER_NAME]) {
      await staffMw(request, reply);
      return;
    }
    await validateAuth(request, reply);
    if (permission && typeof hasPermission === 'function') {
      const permMw = hasPermission(permission);
      await permMw(request, reply);
    }
  };
}

export const WALKIN_TOKEN_HEADER = KIOSK_HEADER_NAME;
export const WALKIN_STAFF_TOKEN_HEADER = STAFF_HEADER_NAME;
