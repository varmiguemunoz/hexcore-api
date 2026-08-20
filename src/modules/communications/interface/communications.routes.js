import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { commValidations } from './communications.validations.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';
import { ENV } from '../../../shared/infrastructure/config/env.js';

export function createCommunicationsRouter({ controller, validateAuth, hasPermission, twilioInboundPlugin }) {
  return async function communicationsRoutes(fastify) {
    if (twilioInboundPlugin) {
      await fastify.register(twilioInboundPlugin);
    }

    fastify.post('/attachments/upload', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.SEND_MESSAGE)],
      handler: controller.uploadAttachments
    });

    fastify.get('/search', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.SEARCH_COMMUNICATIONS),
        validate(commValidations.search, 'query')
      ],
      handler: controller.searchCommunications
    });

    fastify.get('/contacts', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_COMM_CONTACTS),
        validate(commValidations.getContacts, 'query')
      ],
      handler: controller.getContacts
    });

    fastify.post('/contacts', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.CREATE_COMM_CONTACT),
        validate(commValidations.createContact)
      ],
      handler: controller.createContact
    });

    fastify.get('/contacts/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_COMM_CONTACTS),
        validate(commValidations.idParam, 'params')
      ],
      handler: controller.getContactById
    });

    fastify.patch('/contacts/:id/dnd', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.UPDATE_COMM_CONTACT),
        validate(commValidations.idParam, 'params'),
        validate(commValidations.updateDnd)
      ],
      handler: controller.updateContactDnd
    });

    fastify.post('/conversations', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.SEND_MESSAGE), validate(commValidations.startConversation)],
      handler: controller.startConversation
    });

    fastify.get('/conversations', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_COMMUNICATIONS),
        validate(commValidations.getConversations, 'query')
      ],
      handler: controller.getConversations
    });

    fastify.get('/conversations/:id', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_COMMUNICATIONS),
        validate(commValidations.idParam, 'params'),
        validate(commValidations.getMessages, 'query')
      ],
      handler: controller.getConversationById
    });

    fastify.post('/conversations/:id/messages', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.SEND_MESSAGE),
        validate(commValidations.idParam, 'params'),
        validate(commValidations.sendMessage)
      ],
      handler: controller.sendMessage
    });

    fastify.post('/conversations/:id/notes', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.ADD_CONV_NOTE),
        validate(commValidations.idParam, 'params'),
        validate(commValidations.addNote)
      ],
      handler: controller.addConversationNote
    });

    fastify.get('/conversations/:id/notes', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_COMMUNICATIONS),
        validate(commValidations.idParam, 'params'),
        validate(commValidations.getNotes, 'query')
      ],
      handler: controller.getConversationNotes
    });

    fastify.patch('/conversations/:id/notes/:noteId', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.ADD_CONV_NOTE),
        validate(commValidations.noteParams, 'params'),
        validate(commValidations.updateNote)
      ],
      handler: controller.updateConversationNote
    });

    fastify.delete('/conversations/:id/notes/:noteId', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.ADD_CONV_NOTE),
        validate(commValidations.noteParams, 'params')
      ],
      handler: controller.deleteConversationNote
    });

    fastify.patch('/conversations/:id/tags', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_COMM_CONVERSATIONS),
        validate(commValidations.idParam, 'params'),
        validate(commValidations.updateConversationTags)
      ],
      handler: controller.updateConversationTags
    });

    fastify.patch('/conversations/:id/read', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_COMMUNICATIONS),
        validate(commValidations.idParam, 'params')
      ],
      handler: controller.markConversationRead
    });

    fastify.patch('/conversations/:id/status', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_COMM_CONVERSATIONS),
        validate(commValidations.idParam, 'params'),
        validate(commValidations.updateConversationStatus)
      ],
      handler: controller.updateConversationStatus
    });

    fastify.post('/calls/contact', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.MAKE_CALL), validate(commValidations.makeCallToContact)],
      handler: controller.makeCallToContact
    });

    fastify.post('/calls/lead', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.MAKE_CALL), validate(commValidations.makeCallToLead)],
      handler: controller.makeCallToLead
    });

    fastify.get('/a2p/phone-numbers', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_A2P_REGISTRATION),
        validate(commValidations.getAvailablePhoneNumbers, 'query')
      ],
      handler: controller.getAvailablePhoneNumbers
    });

    fastify.post('/a2p/register', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_A2P_REGISTRATION),
        validate(commValidations.registerA2p)
      ],
      handler: controller.registerA2p
    });

    fastify.get('/a2p/registration', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.MANAGE_A2P_REGISTRATION)],
      handler: controller.getA2pRegistration
    });

    fastify.post('/a2p/campaign/resubmit', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_A2P_REGISTRATION),
        validate(commValidations.resubmitA2pCampaign)
      ],
      handler: controller.resubmitA2pCampaign
    });

    // ── Mock registration (local / dev only) ────────────────────────────────────
    // Runs the full A2P flow but creates a mock brand (no TCR fees, no real SMS).
    // Blocked in production to prevent accidental misuse.
    fastify.post('/a2p/mock/register', {
      preHandler: [
        (req, reply, done) => {
          if (ENV.APP_ENV === 'production') {
            return reply.status(403).send({
              error: 'Mock A2P registration is not available in production environments'
            });
          }
          done();
        },
        validateAuth,
        hasPermission(PERMISSIONS.MANAGE_A2P_REGISTRATION),
        validate(commValidations.registerMockA2p)
      ],
      handler: controller.registerMockA2p
    });
  };
}
