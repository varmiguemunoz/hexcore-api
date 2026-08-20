import { ContactRepository } from './infrastructure/contact.repository.js';

import { GetContactsQuery } from './application/commands/get-contacts.query.js';
import { GetContactDetailsQuery } from './application/commands/get-contact-details.query.js';
import { CreatePersonalContactCommand } from './application/commands/create-personal-contact.command.js';
import { CreateBusinessContactCommand } from './application/commands/create-business-contact.command.js';
import { UpdateContactCommand } from './application/commands/update-contact.command.js';
import { DeleteContactCommand } from './application/commands/delete-contact.command.js';
import { SearchContactsCommand } from './application/commands/search-contacts.command.js';
import { AddContactInteractionCommand } from './application/commands/add-contact-interaction.command.js';
import { GetContactTypesQuery } from './application/commands/get-contact-types.query.js';
import { GetCompanyTypesQuery } from './application/commands/get-company-types.query.js';
import { GetAttorneysQuery } from './application/commands/get-attorneys.query.js';

import { ContactController } from './interface/contact.controller.js';
import { createContactRouter } from './interface/contact.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';

export function createContactModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });

  const contactRepo = new ContactRepository({ prisma });

  // ── Application ──────────────────────────────────────────────────────
  const getContactsCmd = new GetContactsQuery({ contactRepo });
  const getContactDetailsCmd = new GetContactDetailsQuery({ contactRepo });
  const createPersonalContactCmd = new CreatePersonalContactCommand({ contactRepo, unitOfWork, eventBus });
  const createBusinessContactCmd = new CreateBusinessContactCommand({ contactRepo, unitOfWork, eventBus });
  const updateContactCmd = new UpdateContactCommand({ contactRepo, unitOfWork, eventBus });
  const deleteContactCmd = new DeleteContactCommand({ contactRepo, unitOfWork, eventBus });
  const searchContactsCmd = new SearchContactsCommand({ contactRepo });
  const addContactInteractionCmd = new AddContactInteractionCommand({ contactRepo, unitOfWork, eventBus });
  const getContactTypesCmd = new GetContactTypesQuery();
  const getCompanyTypesCmd = new GetCompanyTypesQuery();
  const getAttorneysCmd = new GetAttorneysQuery({ contactRepo });

  // ── Interface ────────────────────────────────────────────────────────
  const controller = new ContactController({
    getContactsCmd,
    getContactDetailsCmd,
    createPersonalContactCmd,
    createBusinessContactCmd,
    updateContactCmd,
    deleteContactCmd,
    searchContactsCmd,
    addContactInteractionCmd: addContactInteractionCmd,
    getContactTypesCmd,
    getCompanyTypesCmd,
    getAttorneysCmd
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createContactRouter({ controller, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
