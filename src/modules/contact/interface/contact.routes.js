import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { contactValidations } from './contact.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createContactRouter({ controller, validateAuth, hasPermission }) {
  return async function contactRoutes(fastify) {
    // ── Dropdown routes (before /:id to avoid conflicts) ─────────────────
    fastify.get('/types', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CONTACT_CATALOGS)],
      handler: controller.getContactTypes
    });
    fastify.get('/company-types', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CONTACT_CATALOGS)],
      handler: controller.getCompanyTypes
    });
    fastify.get('/attorneys', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CONTACT_CATALOGS)],
      handler: controller.getAttorneys
    });
    fastify.get('/search', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CONTACTS)],
      handler: controller.searchContacts
    });

    // ── Contact CRUD ─────────────────────────────────────────────────────
    fastify.get('/', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CONTACTS)],
      handler: controller.getContacts
    });
    fastify.get('/:id', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_CONTACTS)],
      handler: controller.getContactDetails
    });

    fastify.post('/personal', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.CREATE_CONTACT),
        validate(contactValidations.createPersonalContact)
      ],
      handler: controller.createPersonalContact
    });
    fastify.post('/business', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.CREATE_CONTACT),
        validate(contactValidations.createBusinessContact)
      ],
      handler: controller.createBusinessContact
    });

    fastify.patch('/:id', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.UPDATE_CONTACT), validate(contactValidations.updateContact)],
      handler: controller.updateContact
    });
    fastify.delete('/:id', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.DELETE_CONTACT)],
      handler: controller.deleteContact
    });

    // ── Sub-resource routes ──────────────────────────────────────────────
    fastify.post('/:id/interactions', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.ADD_CONTACT_INTERACTION),
        validate(contactValidations.addContactInteraction)
      ],
      handler: controller.addContactInteraction
    });
  };
}
