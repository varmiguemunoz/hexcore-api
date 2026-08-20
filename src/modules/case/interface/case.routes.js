import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { caseValidations } from './case.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createCaseRouter({ controller, validateAuth, hasPermission }) {
  return async function caseRoutes(fastify) {
    // ── Dropdown endpoints (before /:id to avoid route conflicts) ────────
    fastify.get('/types', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CASE_TYPES)],
      handler: controller.getCaseTypes
    });

    fastify.get('/incident-types', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CASE_TYPES)],
      handler: controller.getIncidentTypes
    });

    fastify.get('/treatment-types', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CASE_TYPES)],
      handler: controller.getTreatmentTypes
    });

    // ── Case CRUD ───────────────────────────────────────────────────────────
    fastify.get('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CASES)],
      handler: controller.getCases
    });

    fastify.get('/:id', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CASES)],
      handler: controller.getCaseDetails
    });

    fastify.post('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.CREATE_CASE), validate(caseValidations.createCase)],
      handler: controller.createCase
    });

    fastify.patch('/:id', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.UPDATE_CASE), validate(caseValidations.updateCase)],
      handler: controller.updateCase
    });

    fastify.delete('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.DELETE_CASE),
        validate(caseValidations.caseIdParams, 'params')
      ],
      handler: controller.deleteCase
    });

    fastify.patch('/:id/details', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CASE_DETAILS),
        validate(caseValidations.updateCaseDetails)
      ],
      handler: controller.updateCaseDetails
    });

    fastify.patch('/:id/treatment', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CASE_TREATMENT),
        validate(caseValidations.updateCaseTreatment)
      ],
      handler: controller.updateCaseTreatment
    });

    fastify.patch('/:id/status', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CASE_STATUS),
        validate(caseValidations.updateCaseStatus)
      ],
      handler: controller.updateCaseStatus
    });

    fastify.patch('/:id/financial', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CASE_FINANCIAL),
        validate(caseValidations.updateCaseFinancial)
      ],
      handler: controller.updateCaseFinancial
    });

    // ── Archive / Restore ───────────────────────────────────────────────────
    fastify.post('/:id/archive', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.ARCHIVE_CASE), validate(caseValidations.archiveCase)],
      handler: controller.archiveCase
    });

    fastify.post('/:id/restore', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.RESTORE_CASE), validate(caseValidations.restoreCase)],
      handler: controller.restoreCase
    });

    // ── Notes ───────────────────────────────────────────────────────────────
    fastify.post('/:id/notes', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.ADD_CASE_NOTE), validate(caseValidations.addCaseNote)],
      handler: controller.addCaseNote
    });

    // ── Hierarchy ───────────────────────────────────────────────────────────
    fastify.get('/:id/hierarchy', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CASE_HIERARCHY)],
      handler: controller.getCaseHierarchy
    });

    // ── File Access Logging ─────────────────────────────────────────────────
    fastify.post('/:id/files/:fileId/log-access', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_CASES),
        validate(caseValidations.logCaseFileAccessParams, 'params'),
        validate(caseValidations.logCaseFileAccessBody)
      ],
      handler: controller.logCaseFileAccess
    });

    // -- Update case Patient
    fastify.patch('/:id/patient', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CASE_PATIENT),
        validate(caseValidations.updateCasePatient)
      ],
      handler: controller.updateCasePatient
    });

    // ── Lien Negotiations ───────────────────────────────────────────────────
    fastify.get('/:id/lien-negotiations', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_CASES),
        validate(caseValidations.caseIdParams, 'params'),
        validate(caseValidations.listLienNegotiationsQuery, 'query')
      ],
      handler: controller.listLienNegotiations
    });

    fastify.post('/:id/lien-negotiations', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CASE_FINANCIAL),
        validate(caseValidations.caseIdParams, 'params'),
        validate(caseValidations.createLienNegotiation)
      ],
      handler: controller.createLienNegotiation
    });

    fastify.patch('/:id/lien-negotiations/:negotiationId', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_CASE_FINANCIAL),
        validate(caseValidations.lienNegotiationParams, 'params'),
        validate(caseValidations.updateLienNegotiation)
      ],
      handler: controller.updateLienNegotiation
    });

    fastify.post('/:id/lien-negotiations/:negotiationId/approve', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.APPROVE_LIEN_REDUCTIONS),
        validate(caseValidations.lienNegotiationParams, 'params'),
        validate(caseValidations.approveLienNegotiation)
      ],
      handler: controller.approveLienNegotiation
    });
  };
}
