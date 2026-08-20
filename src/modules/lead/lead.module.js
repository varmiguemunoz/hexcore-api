import { LeadRepository } from './infrastructure/lead.repository.js';
import { LeadActivityRepository } from './infrastructure/lead-activity.repository.js';
import { LeadContactRepository } from './infrastructure/lead-contact.repository.js';
import { LeadCaseSupportRepository } from './infrastructure/lead-case-support.repository.js';

import { GetLeadsQuery } from './application/commands/get-leads.query.js';
import { CreateNewLeadCommand } from './application/commands/create-new-lead.command.js';
import { UpdateNewLeadCommand } from './application/commands/update-new-lead.command.js';
import { UpdatePatientCommand } from './application/commands/update-patient.command.js';
import { DeleteLeadCommand } from './application/commands/delete-lead.command.js';
import { UpdateLeadStatusCommand } from './application/commands/update-lead-status.command.js';
import { UpdateIntakeCommand } from './application/commands/update-intake.command.js';
import { ConvertLeadToCaseCommand } from './application/commands/convert-lead-to-case.command.js';
import { GetLeadSourcesQuery } from './application/commands/get-lead-sources.query.js';
import { SearchExistingContactsCommand } from './application/commands/search-existing-contacts.command.js';
import { GetReferralSourcesQuery } from './application/commands/get-referral-sources.query.js';
import { CreateQuickReferralSourceCommand } from './application/commands/create-quick-referral-source.command.js';
import { GetLeadHierarchyByIdQuery } from './application/commands/get-lead-hierarchy-by-id.query.js';

import { LeadController } from './interface/lead.controller.js';
import { createLeadRouter } from './interface/lead.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { createContactSyncService } from '../../shared/domain/contact-sync.service.js';

import { LeadReferencePolicy } from './application/policies/lead-reference.policy.js';

export function createLeadModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });

  const leadRepo = new LeadRepository({ prisma });
  const leadActivityRepo = new LeadActivityRepository({ prisma });
  const leadContactRepo = new LeadContactRepository({ prisma });
  const leadCaseSupportRepo = new LeadCaseSupportRepository({ prisma });

  // ── Domain Services ──────────────────────────────────────────────────
  const leadValidationService = new LeadReferencePolicy({ leadContactRepo, leadActivityRepo });
  const contactSyncService = createContactSyncService({ prisma });

  // ── Application ──────────────────────────────────────────────────────
  const getLeadsCmd = new GetLeadsQuery({ leadRepo });
  const createNewLeadCmd = new CreateNewLeadCommand({
    leadRepo,
    leadCaseSupportRepo,
    leadActivityRepo,
    unitOfWork,
    eventBus,
    leadValidationService,
    contactSyncService
  });
  const getLeadHierarchyByIdCmd = new GetLeadHierarchyByIdQuery({ leadRepo });
  const updateNewLeadCmd = new UpdateNewLeadCommand({
    leadRepo,
    leadActivityRepo,
    unitOfWork,
    eventBus,
    leadValidationService
  });
  const updateLeadStatusCmd = new UpdateLeadStatusCommand({ leadRepo, leadActivityRepo, unitOfWork, eventBus });
  const updateIntakeCmd = new UpdateIntakeCommand({ leadRepo, leadActivityRepo, unitOfWork, eventBus });
  const updatePatientCmd = new UpdatePatientCommand({ leadRepo, leadActivityRepo, unitOfWork, eventBus });
  const deleteLeadCmd = new DeleteLeadCommand({ leadRepo, leadActivityRepo, unitOfWork, eventBus });
  const convertLeadToCaseCmd = new ConvertLeadToCaseCommand({
    leadRepo,
    leadContactRepo,
    leadCaseSupportRepo,
    leadActivityRepo,
    unitOfWork,
    eventBus
  });
  const getLeadSourcesCmd = new GetLeadSourcesQuery({ leadRepo, leadActivityRepo });
  const searchExistingContactsCmd = new SearchExistingContactsCommand({ leadContactRepo });
  const getReferralSourcesCmd = new GetReferralSourcesQuery({ leadContactRepo });
  const createQuickReferralSourceCmd = new CreateQuickReferralSourceCommand({
    leadContactRepo,
    leadActivityRepo,
    unitOfWork,
    eventBus
  });

  // ── Interface ────────────────────────────────────────────────────────
  const controller = new LeadController({
    getLeadsCmd,
    createNewLeadCmd,
    updateNewLeadCmd,
    updatePatientCmd,
    deleteLeadCmd,
    updateLeadStatusCmd,
    updateIntakeCmd,
    convertLeadToCaseCmd,
    searchExistingContactsCmd,
    getLeadSourcesCmd,
    getReferralSourcesCmd,
    createQuickReferralSourceCmd,
    getLeadHierarchyByIdCmd
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createLeadRouter({ controller, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
