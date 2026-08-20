import { ClinicRepository } from './infrastructure/clinic.repository.js';

import { GetClinicsQuery } from './application/commands/get-clinics.query.js';
import { GetClinicByIdQuery } from './application/commands/get-clinic-by-id.query.js';
import { CreateClinicCommand } from './application/commands/create-clinic.command.js';
import { UpdateClinicCommand } from './application/commands/update-clinic.command.js';
import { DeleteClinicCommand } from './application/commands/delete-clinic.command.js';
import { UpdateClinicProviderCommand } from './application/commands/update-clinic-provider.command.js';
import { UpdateClinicLocationCommand } from './application/commands/update-clinic-location.command.js';
import { UpdateClinicPracticeAreasCommand } from './application/commands/update-clinic-practice-areas.command.js';

import { ClinicController } from './interface/clinic.controller.js';
import { createClinicRouter } from './interface/clinic.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { createContactSyncService } from '../../shared/domain/contact-sync.service.js';

export function createClinicModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });
  const clinicRepo = new ClinicRepository({ prisma });
  const contactSyncService = createContactSyncService({ prisma });

  // ── Application ──────────────────────────────────────────────────────────
  const getClinicsQuery = new GetClinicsQuery({ clinicRepo });
  const getClinicByIdQuery = new GetClinicByIdQuery({ clinicRepo });
  const createClinicCommand = new CreateClinicCommand({ clinicRepo, unitOfWork, eventBus, contactSyncService });
  const updateClinicCommand = new UpdateClinicCommand({ clinicRepo, unitOfWork, eventBus });
  const deleteClinicCommand = new DeleteClinicCommand({ clinicRepo, unitOfWork, eventBus });
  const updateClinicProviderCommand = new UpdateClinicProviderCommand({ clinicRepo, unitOfWork, eventBus });
  const updateClinicLocationCommand = new UpdateClinicLocationCommand({ clinicRepo, unitOfWork, eventBus });
  const updateClinicPracticeAreasCommand = new UpdateClinicPracticeAreasCommand({ clinicRepo, unitOfWork, eventBus });

  // ── Interface ────────────────────────────────────────────────────────────
  const controller = new ClinicController({
    getClinicsQuery,
    getClinicByIdQuery,
    createClinicCommand,
    updateClinicCommand,
    deleteClinicCommand,
    updateClinicProviderCommand,
    updateClinicLocationCommand,
    updateClinicPracticeAreasCommand
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createClinicRouter({ controller, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
