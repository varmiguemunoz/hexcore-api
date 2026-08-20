import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { partnerValidations } from './partner.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createPartnerRouter({ controller, validateAuth, hasPermission }) {
  return async function partnerRoutes(fastify) {
    fastify.get('/catalogs', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_PARTNERS)],
      handler: controller.getPartnerCatalogs
    });

    fastify.get('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_PARTNERS)],
      handler: controller.getAllPartners
    });

    fastify.post('/bulk-delete', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.DELETE_PARTNER),
        validate(partnerValidations.bulkDeletePartnersBody, 'body')
      ],
      handler: controller.bulkDeletePartners
    });

    fastify.get('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_PARTNERS),
        validate(partnerValidations.partnerIdParams, 'params')
      ],
      handler: controller.getPartnerById
    });

    fastify.get('/:id/hierarchy', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_PARTNER_HIERARCHY),
        validate(partnerValidations.partnerIdParams, 'params')
      ],
      handler: controller.getPartnerHierarchyById
    });

    fastify.get('/:id/referral-stats', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_PARTNER_REFERRAL_STATS),
        validate(partnerValidations.partnerIdParams, 'params')
      ],
      handler: controller.getPartnerReferralStats
    });

    fastify.post('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.CREATE_PARTNER), validate(partnerValidations.createPartner)],
      handler: controller.createPartner
    });
    fastify.patch('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_PARTNER),
        validate(partnerValidations.partnerIdParams, 'params'),
        validate(partnerValidations.updatePartnerBody, 'body')
      ],
      handler: controller.updatePartner
    });
    fastify.delete('/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.DELETE_PARTNER),
        validate(partnerValidations.partnerIdParams, 'params')
      ],
      handler: controller.deletePartner
    });

    fastify.patch('/:id/organization', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_PARTNER_ORGANIZATION),
        validate(partnerValidations.partnerIdParams, 'params'),
        validate(partnerValidations.updatePartnerOrganization, 'body')
      ],
      handler: controller.updatePartnerOrganization
    });

    fastify.patch('/:id/contact', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_PARTNER_CONTACT),
        validate(partnerValidations.partnerIdParams, 'params'),
        validate(partnerValidations.updatePartnerContactBody, 'body')
      ],
      handler: controller.updatePartnerContact
    });

    fastify.patch('/:id/profile', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_PARTNER_PROFILE),
        validate(partnerValidations.partnerIdParams, 'params'),
        validate(partnerValidations.updatePartnerProfileBody, 'body')
      ],
      handler: controller.updatePartnerProfile
    });
  };
}
