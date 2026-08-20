import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { soapValidations } from './soap.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createSoapRouter({ controller, validateAuth, hasPermission }) {
  return async function soapRoutes(fastify) {
    fastify.get('/soap-templates', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_SOAP_NOTES)],
      handler: controller.getSoapTemplates
    });

    fastify.get('/:id/soap-notes', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_SOAP_NOTES),
        validate(soapValidations.caseIdParams, 'params'),
        validate(soapValidations.listSoapNotes, 'query')
      ],
      handler: controller.listSoapNotes
    });

    fastify.post('/:id/soap-notes', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_SOAP_NOTES),
        validate(soapValidations.caseIdParams, 'params'),
        validate(soapValidations.createSoapNote)
      ],
      handler: controller.createSoapNote
    });

    fastify.get('/:id/soap-notes/:noteId', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_SOAP_NOTES),
        validate(soapValidations.soapNoteParams, 'params')
      ],
      handler: controller.getSoapNote
    });

    fastify.patch('/:id/soap-notes/:noteId', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_SOAP_NOTES),
        validate(soapValidations.soapNoteParams, 'params'),
        validate(soapValidations.updateSoapNote)
      ],
      handler: controller.updateSoapNote
    });

    fastify.post('/:id/soap-notes/:noteId/finalize', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_SOAP_NOTES),
        validate(soapValidations.soapNoteParams, 'params')
      ],
      handler: controller.finalizeSoapNote
    });

    fastify.post('/:id/soap-notes/:noteId/amend', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_SOAP_NOTES),
        validate(soapValidations.soapNoteParams, 'params'),
        validate(soapValidations.amendSoapNote)
      ],
      handler: controller.amendSoapNote
    });
  };
}
