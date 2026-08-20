import { SoapRepository } from './infrastructure/soap.repository.js';
import { CreateSoapNoteCommand } from './application/commands/create-soap-note.command.js';
import { UpdateSoapNoteCommand } from './application/commands/update-soap-note.command.js';
import { FinalizeSoapNoteCommand } from './application/commands/finalize-soap-note.command.js';
import { AmendSoapNoteCommand } from './application/commands/amend-soap-note.command.js';
import { GetSoapNoteCommand } from './application/commands/get-soap-note.command.js';
import { ListSoapNotesCommand } from './application/commands/list-soap-notes.command.js';
import { GetSoapTemplatesQuery } from './application/commands/get-soap-templates.query.js';
import { SoapController } from './interface/soap.controller.js';
import { createSoapRouter } from './interface/soap.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';

export function createSoapModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });
  const soapRepo = new SoapRepository({ prisma });

  // ── Application ──────────────────────────────────────────────────────────
  const createSoapNoteCommand = new CreateSoapNoteCommand({ soapRepo, unitOfWork, eventBus });
  const updateSoapNoteCommand = new UpdateSoapNoteCommand({ soapRepo, unitOfWork, eventBus });
  const finalizeSoapNoteCommand = new FinalizeSoapNoteCommand({ soapRepo, unitOfWork, eventBus });
  const amendSoapNoteCommand = new AmendSoapNoteCommand({ soapRepo, unitOfWork, eventBus });
  const getSoapNoteCommand = new GetSoapNoteCommand({ soapRepo });
  const listSoapNotesCommand = new ListSoapNotesCommand({ soapRepo });
  const getSoapTemplatesQuery = new GetSoapTemplatesQuery({ soapRepo });

  // ── Interface ────────────────────────────────────────────────────────────
  const controller = new SoapController({
    createSoapNoteCommand,
    updateSoapNoteCommand,
    finalizeSoapNoteCommand,
    amendSoapNoteCommand,
    getSoapNoteCommand,
    listSoapNotesCommand,
    getSoapTemplatesQuery
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createSoapRouter({ controller, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
