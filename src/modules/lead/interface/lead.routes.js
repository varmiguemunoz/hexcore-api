import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { leadValidations } from './lead.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createLeadRouter({ controller, validateAuth, hasPermission }) {
  return async function leadRoutes(fastify) {
    // ── Dropdown / lookup routes (before ID routes) ──────────────────────
    fastify.get('/search-contacts', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.SEARCH_LEAD_CONTACTS)],
      handler: controller.searchExistingContacts
    });
    fastify.get('/sources', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_LEAD_SOURCES)],
      handler: controller.getLeadSources
    });
    fastify.get('/referral-sources', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_LEAD_SOURCES)],
      handler: controller.getReferralSources
    });
    fastify.post('/referral-sources/quick', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.CREATE_QUICK_REFERRAL_SOURCE),
        validate(leadValidations.createQuickReferralSource)
      ],
      handler: controller.createQuickReferralSource
    });

    // ── CRUD routes ──────────────────────────────────────────────────────
    fastify.get('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_LEADS)],
      handler: controller.getLeads
    });

    fastify.post('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.CREATE_LEAD), validate(leadValidations.createLead)],
      handler: controller.createLead
    });

    fastify.patch('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_LEAD),
        validate(leadValidations.leadIdParams, 'params'),
        validate(leadValidations.updateLead)
      ],
      handler: controller.updateLead
    });

    fastify.delete('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.DELETE_LEAD),
        validate(leadValidations.leadIdParams, 'params')
      ],
      handler: controller.deleteLead
    });

    // ── ID-specific action routes ────────────────────────────────────────
    fastify.patch('/:id/status', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_LEAD_STATUS),
        validate(leadValidations.leadIdParams, 'params'),
        validate(leadValidations.updateLeadStatus)
      ],
      handler: controller.updateLeadStatus
    });

    fastify.post('/:id/convert', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.CONVERT_LEAD),
        validate(leadValidations.leadIdParams, 'params'),
        validate(leadValidations.convertLeadToCase)
      ],
      handler: controller.convertLeadToCase
    });

    // ── Hierarchy and patient updates ────────────────────────────────────────
    fastify.patch('/:id/patient', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_LEAD_PATIENT),
        validate(leadValidations.leadIdParams, 'params'),
        validate(leadValidations.updateLeadPatient)
      ],
      handler: controller.updatePatient
    });

    fastify.get('/:id/hierarchy', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_LEAD_HIERARCHY),
        validate(leadValidations.leadIdParams, 'params')
      ],
      handler: controller.getLeadHierarchyById
    });

    fastify.patch('/:id/intake', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_LEAD_INTAKE),
        validate(leadValidations.leadIdParams, 'params'),
        validate(leadValidations.updateLeadIntake)
      ],
      handler: controller.updateIntake
    });
  };
}
