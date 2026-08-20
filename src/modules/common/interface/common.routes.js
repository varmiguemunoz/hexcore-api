import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { commonValidations } from './common.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createCommonRouter({ controller, fileController, importController, validateAuth, hasPermission }) {
  return async function commonRoutes(fastify) {
    fastify.get('/states', { handler: controller.getStates });
    fastify.get('/countries', { handler: controller.getCountries });
    fastify.get('/proxy-file', {
      preHandler: [validate(commonValidations.proxyFile, 'query')],
      handler: fileController.proxyFile
    });

    fastify.get('/referral-sources', {
      preHandler: [validateAuth, hasPermission([PERMISSIONS.VIEW_LEADS, PERMISSIONS.VIEW_CASES])],
      handler: controller.getReferralSources
    });

    fastify.get('/marketing-channels', {
      preHandler: [validateAuth, hasPermission([PERMISSIONS.VIEW_LEADS, PERMISSIONS.VIEW_CASES])],
      handler: controller.getMarketingChannels
    });

    fastify.get('/file-categories', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CASES)],
      handler: controller.getFileCategories
    });

    fastify.get('/lead-statuses', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_LEADS)],
      handler: controller.getLeadStatuses
    });

    fastify.get('/case-statuses', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CASES)],
      handler: controller.getCaseStatuses
    });

    fastify.get('/injury-types', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CASE_TYPES)],
      handler: controller.getInjuryTypes
    });

    fastify.get('/practice-areas', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_PARTNERS)],
      handler: controller.getPracticeAreas
    });

    fastify.get('/medical-practice-areas', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CLINICS)],
      handler: controller.getMedicalPracticeAreas
    });

    fastify.get('/activity-types', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_ACTIVITY_TYPES)],
      handler: controller.getActivityTypes
    });

    fastify.get('/system-info', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_SYSTEM_INFO)],
      handler: controller.getSystemInfo
    });

    fastify.get('/search', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.GLOBAL_SEARCH),
        validate(commonValidations.globalSearch, 'query')
      ],
      handler: controller.globalSearch
    });

    fastify.post('/upload', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.UPLOAD_FILE), validate(commonValidations.fileUpload)],
      handler: fileController.uploadFile
    });

    fastify.post('/upload-file', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.UPLOAD_FILE)],
      handler: fileController.uploadFileToS3
    });

    fastify.get('/files/job/:jobId', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.UPLOAD_FILE)],
      handler: fileController.getUploadJobStatus
    });

    fastify.post('/import/leads', {
      preHandler: [validateAuth, hasPermission([PERMISSIONS.CREATE_LEAD, PERMISSIONS.UPDATE_LEAD])],
      handler: importController.importLeads
    });

    fastify.post('/import/cases', {
      preHandler: [validateAuth, hasPermission([PERMISSIONS.CREATE_CASE, PERMISSIONS.UPDATE_CASE])],
      handler: importController.importCases
    });

    fastify.post('/import/partners', {
      preHandler: [validateAuth, hasPermission([PERMISSIONS.CREATE_PARTNER, PERMISSIONS.UPDATE_PARTNER])],
      handler: importController.importPartners
    });

    fastify.post('/import/clinics', {
      preHandler: [validateAuth, hasPermission([PERMISSIONS.CREATE_CLINIC, PERMISSIONS.UPDATE_CLINIC])],
      handler: importController.importClinics
    });

    fastify.delete('/files/:id', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.DELETE_FILE)],
      handler: fileController.deleteFile
    });

    fastify.post('/validate-email', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VALIDATE_EMAIL), validate(commonValidations.validateEmail)],
      handler: controller.validateEmail
    });

    fastify.post('/validate-phone', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VALIDATE_PHONE), validate(commonValidations.validatePhone)],
      handler: controller.validatePhone
    });

    fastify.patch('/notifications/read-all', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.MARK_ALL_NOTIFICATIONS_READ)],
      handler: controller.markAllNotificationsRead
    });
  };
}
