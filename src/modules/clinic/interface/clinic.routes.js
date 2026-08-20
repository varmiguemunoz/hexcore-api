import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { clinicValidations } from './clinic.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createClinicRouter({ controller, validateAuth, hasPermission }) {
  return async function clinicRoutes(fastify) {
    // GET / — list clinics with pagination/filtering
    fastify.get('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CLINICS)],
      handler: controller.getClinics
    });

    // GET /:id — single clinic details
    fastify.get('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_CLINICS),
        validate(clinicValidations.clinicIdParams, 'params')
      ],
      handler: controller.getClinicById
    });

    // POST / — create new clinic
    fastify.post('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.CREATE_CLINIC), validate(clinicValidations.createClinic)],
      handler: controller.createClinic
    });

    // PATCH /:id — update existing clinic
    fastify.patch('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CLINIC),
        validate(clinicValidations.clinicIdParams, 'params'),
        validate(clinicValidations.updateClinic)
      ],
      handler: controller.updateClinic
    });

    // DELETE /:id — soft delete clinic
    fastify.delete('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.DELETE_CLINIC),
        validate(clinicValidations.clinicIdParams, 'params')
      ],
      handler: controller.deleteClinic
    });

    fastify.patch('/:id/provider', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CLINIC_PROVIDER),
        validate(clinicValidations.clinicIdParams, 'params'),
        validate(clinicValidations.updateClinicProvider)
      ],
      handler: controller.updateClinicProvider
    });

    fastify.patch('/:id/location', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CLINIC_LOCATION),
        validate(clinicValidations.clinicIdParams, 'params'),
        validate(clinicValidations.updateClinicLocation, 'body')
      ],
      handler: controller.updateClinicLocation
    });

    fastify.patch('/:id/practice-areas', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CLINIC_PRACTICE_AREAS),
        validate(clinicValidations.clinicIdParams, 'params'),
        validate(clinicValidations.updateClinicPracticeAreas, 'body')
      ],
      handler: controller.updateClinicPracticeAreas
    });
  };
}
