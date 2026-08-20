import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { schedulingValidations } from './scheduling.validation.js';

export function createSchedulingRouter({ controller, validateAuth }) {
  return async function schedulingRoutes(fastify) {
    // ── Providers ─────────────────────────────────────────────────────────────
    fastify.get('/providers', {
      preHandler: [validateAuth],
      handler: controller.getProviders
    });

    fastify.get('/providers/:id', {
      preHandler: [validateAuth, validate(schedulingValidations.idParams, 'params')],
      handler: controller.getProviderById
    });

    fastify.post('/providers', {
      preHandler: [validateAuth, validate(schedulingValidations.createProvider)],
      handler: controller.createProvider
    });

    fastify.patch('/providers/:id', {
      preHandler: [
        validateAuth,
        validate(schedulingValidations.idParams, 'params'),
        validate(schedulingValidations.updateProvider)
      ],
      handler: controller.updateProvider
    });

    fastify.delete('/providers/:id', {
      preHandler: [validateAuth, validate(schedulingValidations.idParams, 'params')],
      handler: controller.deleteProvider
    });

    // ── Calendar view ─────────────────────────────────────────────────────────
    fastify.get('/calendar', {
      preHandler: [validateAuth, validate(schedulingValidations.getCalendar, 'query')],
      handler: controller.getCalendar
    });

    // ── Conflict check ────────────────────────────────────────────────────────
    fastify.post('/check-conflict', {
      preHandler: [validateAuth, validate(schedulingValidations.checkConflict)],
      handler: controller.checkConflict
    });

    // ── Clinic locations ──────────────────────────────────────────────────────
    fastify.get('/clinic-locations', {
      preHandler: [validateAuth],
      handler: controller.getClinicLocations
    });

    fastify.post('/clinic-locations', {
      preHandler: [validateAuth, validate(schedulingValidations.createClinicLocation)],
      handler: controller.createClinicLocation
    });

    fastify.patch('/clinic-locations/:id', {
      preHandler: [
        validateAuth,
        validate(schedulingValidations.idParams, 'params'),
        validate(schedulingValidations.updateClinicLocation)
      ],
      handler: controller.updateClinicLocation
    });

    fastify.delete('/clinic-locations/:id', {
      preHandler: [validateAuth, validate(schedulingValidations.idParams, 'params')],
      handler: controller.deleteClinicLocation
    });

    // ── Appointment types ─────────────────────────────────────────────────────
    fastify.get('/appointment-types', {
      preHandler: [validateAuth],
      handler: controller.getAppointmentTypes
    });

    fastify.post('/appointment-types', {
      preHandler: [validateAuth, validate(schedulingValidations.createAppointmentType)],
      handler: controller.createAppointmentType
    });

    fastify.patch('/appointment-types/:id', {
      preHandler: [
        validateAuth,
        validate(schedulingValidations.idParams, 'params'),
        validate(schedulingValidations.updateAppointmentType)
      ],
      handler: controller.updateAppointmentType
    });

    fastify.delete('/appointment-types/:id', {
      preHandler: [validateAuth, validate(schedulingValidations.idParams, 'params')],
      handler: controller.deleteAppointmentType
    });

    // ── CRUD ──────────────────────────────────────────────────────────────────
    fastify.get('/', {
      preHandler: [validateAuth],
      handler: controller.getAppointments
    });

    fastify.get('/:id', {
      preHandler: [validateAuth, validate(schedulingValidations.idParams, 'params')],
      handler: controller.getAppointmentById
    });

    fastify.post('/', {
      preHandler: [validateAuth, validate(schedulingValidations.createAppointment)],
      handler: controller.createAppointment
    });

    fastify.patch('/:id', {
      preHandler: [
        validateAuth,
        validate(schedulingValidations.idParams, 'params'),
        validate(schedulingValidations.updateAppointment)
      ],
      handler: controller.updateAppointment
    });

    fastify.patch('/:id/status', {
      preHandler: [
        validateAuth,
        validate(schedulingValidations.idParams, 'params'),
        validate(schedulingValidations.updateAppointmentStatus)
      ],
      handler: controller.updateAppointmentStatus
    });

    fastify.patch('/:id/reschedule', {
      preHandler: [
        validateAuth,
        validate(schedulingValidations.idParams, 'params'),
        validate(schedulingValidations.rescheduleAppointment)
      ],
      handler: controller.rescheduleAppointment
    });

    fastify.delete('/:id', {
      preHandler: [validateAuth, validate(schedulingValidations.idParams, 'params')],
      handler: controller.deleteAppointment
    });
  };
}
