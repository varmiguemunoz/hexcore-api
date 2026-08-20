import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { walkinValidations } from './walkin.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createWalkinRouter({ controller, validateAuth, validateWalkinToken, hasPermission, createDualAuth }) {
  // Safety net: if the module wiring didn't pass createDualAuth (older callers), build a
  // single-auth fallback that only allows JWT — keeps existing behaviour from breaking.
  const dual = (permission) =>
    typeof createDualAuth === 'function'
      ? createDualAuth({ permission })
      : async (request, reply) => {
          await validateAuth(request, reply);
          await hasPermission(permission)(request, reply);
        };

  return async function walkinRoutes(fastify) {
    // ── Public kiosk (X-Walkin-Token header) ─────────────────────────
    fastify.post('/check-in', {
      config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
      preHandler: [validateWalkinToken, validate(walkinValidations.checkIn)],
      handler: controller.checkIn
    });

    // ── Queue + actions: JWT OR staff walkin token ──────────────────
    fastify.get('/queue', {
      preHandler: [dual(PERMISSIONS.VIEW_WALKIN_QUEUE), validate(walkinValidations.getQueueQuery, 'query')],
      handler: controller.getQueue
    });

    fastify.post('/:id/call', {
      preHandler: [
        dual(PERMISSIONS.MANAGE_WALKIN_QUEUE),
        validate(walkinValidations.idParams, 'params'),
        validate(walkinValidations.callBody)
      ],
      handler: controller.call
    });

    fastify.post('/:id/complete', {
      preHandler: [
        dual(PERMISSIONS.MANAGE_WALKIN_QUEUE),
        validate(walkinValidations.idParams, 'params'),
        validate(walkinValidations.completeBody)
      ],
      handler: controller.complete
    });

    fastify.post('/:id/cancel', {
      preHandler: [
        dual(PERMISSIONS.MANAGE_WALKIN_QUEUE),
        validate(walkinValidations.idParams, 'params'),
        validate(walkinValidations.cancelBody)
      ],
      handler: controller.cancel
    });

    fastify.post('/:id/no-show', {
      preHandler: [
        dual(PERMISSIONS.MANAGE_WALKIN_QUEUE),
        validate(walkinValidations.idParams, 'params'),
        validate(walkinValidations.noShowBody)
      ],
      handler: controller.noShow
    });

    fastify.post('/:id/assign-patient', {
      preHandler: [
        dual(PERMISSIONS.MANAGE_WALKIN_QUEUE),
        validate(walkinValidations.idParams, 'params'),
        validate(walkinValidations.assignPatientBody)
      ],
      handler: controller.assignPatient
    });

    fastify.post('/:id/create-lead', {
      preHandler: [
        dual(PERMISSIONS.MANAGE_WALKIN_QUEUE),
        validate(walkinValidations.idParams, 'params'),
        validate(walkinValidations.createLeadBody)
      ],
      handler: controller.createLead
    });
  };
}

export function createWalkinDeviceRouter({ controller, validateAuth, hasPermission }) {
  return async function walkinDeviceRoutes(fastify) {
    fastify.get('/', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_WALKIN_DEVICES),
        validate(walkinValidations.listDevicesQuery, 'query')
      ],
      handler: controller.listDevices
    });

    fastify.post('/', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_WALKIN_DEVICES),
        validate(walkinValidations.createDeviceBody)
      ],
      handler: controller.createDevice
    });

    fastify.delete('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_WALKIN_DEVICES),
        validate(walkinValidations.idParams, 'params')
      ],
      handler: controller.revokeDevice
    });
  };
}
