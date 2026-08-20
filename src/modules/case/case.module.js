import { logger } from '../../shared/infrastructure/logging/logger.js';
import { CaseRepository } from './infrastructure/case.repository.js';
import { CaseWriteSupportRepository } from './infrastructure/case-write-support.repository.js';
import { CaseActivityRepository } from './infrastructure/case-activity.repository.js';
import { CaseTreatmentRepository } from './infrastructure/case-treatment.repository.js';
import { CaseFileRepository } from './infrastructure/case-file.repository.js';
import { LienNegotiationRepository } from './infrastructure/lien-negotiation.repository.js';

import { GetCasesQuery } from './application/commands/get-cases.query.js';
import { GetCaseDetailsQuery } from './application/commands/get-case-details.query.js';
import { CreateCaseCommand } from './application/commands/create-case.command.js';
import { UpdateCaseCommand } from './application/commands/update-case.command.js';
import { ArchiveCaseCommand } from './application/commands/archive-case.command.js';
import { RestoreCaseCommand } from './application/commands/restore-case.command.js';
import { AddCaseNoteCommand } from './application/commands/add-case-note.command.js';
import { GetCaseTypesQuery } from './application/commands/get-case-types.query.js';
import { GetIncidentTypesQuery } from './application/commands/get-incident-types.query.js';
import { GetTreatmentTypesQuery } from './application/commands/get-treatment-types.query.js';
import { GetCaseHierarchyQuery } from './application/commands/get-case-hierarchy.query.js';
import { UpdateCasePatientCommand } from './application/commands/update-case-patient.command.js';
import { UpdateCaseDetailsCommand } from './application/commands/update-case-details.command.js';
import { UpdateCaseTreatmentCommand } from './application/commands/update-case-treatment.command.js';
import { UpdateCaseStatusCommand } from './application/commands/update-case-status.command.js';
import { UpdateCaseFinancialCommand } from './application/commands/update-case-financial.command.js';
import { DeleteCaseCommand } from './application/commands/delete-case.command.js';
import { LogCaseFileAccessCommand } from './application/commands/log-case-file-access.command.js';
import { ListLienNegotiationsQuery } from './application/commands/list-lien-negotiations.query.js';
import { CreateLienNegotiationCommand } from './application/commands/create-lien-negotiation.command.js';
import { UpdateLienNegotiationCommand } from './application/commands/update-lien-negotiation.command.js';
import { ApproveLienNegotiationCommand } from './application/commands/approve-lien-negotiation.command.js';
import { CaseReferencePolicy } from './application/policies/case-reference.policy.js';

import { CaseController } from './interface/case.controller.js';
import { createCaseRouter } from './interface/case.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import { deleteFromS3 } from '../../shared/infrastructure/storage/upload.service.js';

import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { createContactSyncService } from '../../shared/domain/contact-sync.service.js';

export function createCaseModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });

  const caseRepo = new CaseRepository({ prisma });
  const caseWriteSupportRepo = new CaseWriteSupportRepository({ prisma });
  const caseActivityRepo = new CaseActivityRepository({ prisma });
  const caseTreatmentRepo = new CaseTreatmentRepository({ prisma });
  const caseFileRepo = new CaseFileRepository({ prisma });
  const lienNegotiationRepo = new LienNegotiationRepository({ prisma });

  const caseReferenceValidationService = new CaseReferencePolicy({ caseRepo, caseActivityRepo });
  const contactSyncService = createContactSyncService({ prisma });

  // ── Application ──────────────────────────────────────────────────────────
  const getCasesQuery = new GetCasesQuery({ caseRepo });
  const getCaseDetailsQuery = new GetCaseDetailsQuery({ caseRepo, caseActivityRepo });
  const createCaseCommand = new CreateCaseCommand({
    caseRepo,
    caseWriteSupportRepo,
    caseActivityRepo,
    caseTreatmentRepo,
    unitOfWork,
    eventBus,
    caseReferenceValidationService,
    contactSyncService,
    logger
  });
  const updateCaseCommand = new UpdateCaseCommand({
    caseRepo,
    caseWriteSupportRepo,
    caseActivityRepo,
    caseTreatmentRepo,
    caseFileRepo,
    unitOfWork,
    eventBus,
    caseReferenceValidationService
  });
  const archiveCaseCommand = new ArchiveCaseCommand({ caseRepo, caseActivityRepo, unitOfWork, eventBus });
  const restoreCaseCommand = new RestoreCaseCommand({ caseRepo, caseActivityRepo, unitOfWork, eventBus });
  const addCaseNoteCommand = new AddCaseNoteCommand({ caseRepo, caseActivityRepo, unitOfWork, eventBus });
  const getCaseTypesQuery = new GetCaseTypesQuery();
  const getIncidentTypesQuery = new GetIncidentTypesQuery();
  const getTreatmentTypesQuery = new GetTreatmentTypesQuery();
  const getCaseHierarchyQuery = new GetCaseHierarchyQuery({ caseRepo, caseActivityRepo });
  const updateCasePatientCommand = new UpdateCasePatientCommand({
    caseRepo,
    caseWriteSupportRepo,
    caseActivityRepo,
    unitOfWork,
    eventBus
  });
  const updateCaseDetailsCommand = new UpdateCaseDetailsCommand({
    caseRepo,
    caseActivityRepo,
    caseFileRepo,
    unitOfWork,
    eventBus,
    caseReferenceValidationService
  });
  const updateCaseTreatmentCommand = new UpdateCaseTreatmentCommand({
    caseRepo,
    caseActivityRepo,
    caseTreatmentRepo,
    unitOfWork,
    eventBus
  });
  const updateCaseStatusCommand = new UpdateCaseStatusCommand({ caseRepo, caseActivityRepo, unitOfWork, eventBus });
  const updateCaseFinancialCommand = new UpdateCaseFinancialCommand({
    caseRepo,
    caseActivityRepo,
    unitOfWork,
    eventBus
  });
  const deleteCaseCommand = new DeleteCaseCommand({
    caseRepo,
    caseActivityRepo,
    caseTreatmentRepo,
    caseFileRepo,
    unitOfWork,
    eventBus,
    deleteFromS3
  });
  const logCaseFileAccessCommand = new LogCaseFileAccessCommand({ caseFileRepo });

  const listLienNegotiationsQuery = new ListLienNegotiationsQuery({ lienNegotiationRepo });
  const createLienNegotiationCommand = new CreateLienNegotiationCommand({
    lienNegotiationRepo,
    caseActivityRepo,
    unitOfWork
  });
  const updateLienNegotiationCommand = new UpdateLienNegotiationCommand({
    lienNegotiationRepo,
    caseActivityRepo,
    unitOfWork
  });
  const approveLienNegotiationCommand = new ApproveLienNegotiationCommand({
    lienNegotiationRepo,
    caseActivityRepo,
    unitOfWork
  });

  // ── Interface ────────────────────────────────────────────────────────────
  const controller = new CaseController({
    getCasesQuery,
    getCaseDetailsQuery,
    createCaseCommand,
    updateCaseCommand,
    archiveCaseCommand,
    restoreCaseCommand,
    addCaseNoteCommand,
    getCaseTypesQuery,
    getIncidentTypesQuery,
    getTreatmentTypesQuery,
    getCaseHierarchyQuery,
    updateCasePatientCommand,
    updateCaseDetailsCommand,
    updateCaseTreatmentCommand,
    updateCaseStatusCommand,
    updateCaseFinancialCommand,
    deleteCaseCommand,
    logCaseFileAccessCommand,
    listLienNegotiationsQuery,
    createLienNegotiationCommand,
    updateLienNegotiationCommand,
    approveLienNegotiationCommand
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createCaseRouter({ controller, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
