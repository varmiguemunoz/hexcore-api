import { PartnerRepository } from './infrastructure/partner.repository.js';
import { PartnerAnalyticsRepository } from './infrastructure/partner-analytics.repository.js';
import { GetAllPartnersQuery } from './application/commands/get-all-partners.query.js';
import { CreatePartnerCommand } from './application/commands/create-partner.command.js';
import { UpdatePartnerCommand } from './application/commands/update-partner.command.js';
import { DeletePartnerCommand } from './application/commands/delete-partner.command.js';
import { BulkDeletePartnerCommand } from './application/commands/bulk-delete-partner.command.js';
import { UpdatePartnerOrganizationCommand } from './application/commands/update-partner-organization.command.js';
import { UpdatePartnerContactCommand } from './application/commands/update-partner-contact.command.js';
import { UpdatePartnerProfileCommand } from './application/commands/update-partner-profile.command.js';
import { GetPartnerByIdQuery } from './application/commands/get-partner-by-id.query.js';
import { GetPartnerHierarchyByIdQuery } from './application/commands/get-partner-hierarchy-by-id.query.js';
import { GetPartnerReferralStatsQuery } from './application/commands/get-partner-referral-stats.query.js';
import { GetPartnerCatalogsQuery } from './application/commands/get-partner-catalogs.query.js';
import { CaseActivityRepository } from '../case/infrastructure/case-activity.repository.js';
import { ClinicRepository } from '../clinic/infrastructure/clinic.repository.js';

import { PartnerController } from './interface/partner.controller.js';
import { createPartnerRouter } from './interface/partner.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { createContactSyncService } from '../../shared/domain/contact-sync.service.js';

export function createPartnerModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });

  const partnerRepo = new PartnerRepository({ prisma });
  const partnerAnalyticsRepo = new PartnerAnalyticsRepository({ prisma });
  const caseActivityRepo = new CaseActivityRepository({ prisma });
  const clinicRepo = new ClinicRepository({ prisma });
  const contactSyncService = createContactSyncService({ prisma });

  // ── Application ──────────────────────────────────────────────────────
  const getAllPartnersCmd = new GetAllPartnersQuery({ partnerRepo, partnerAnalyticsRepo });
  const createPartnerCmd = new CreatePartnerCommand({
    partnerRepo,
    clinicRepo,
    caseActivityRepo,
    unitOfWork,
    eventBus,
    contactSyncService
  });
  const updatePartnerCmd = new UpdatePartnerCommand({ partnerRepo, caseActivityRepo, unitOfWork, eventBus, contactSyncService });
  const deletePartnerCmd = new DeletePartnerCommand({ partnerRepo, caseActivityRepo, unitOfWork, eventBus });
  const bulkDeletePartnerCmd = new BulkDeletePartnerCommand({ partnerRepo, caseActivityRepo, unitOfWork, eventBus });
  const updatePartnerOrganizationCmd = new UpdatePartnerOrganizationCommand({
    partnerRepo,
    caseActivityRepo,
    unitOfWork,
    eventBus
  });
  const updatePartnerContactCmd = new UpdatePartnerContactCommand({
    partnerRepo,
    caseActivityRepo,
    unitOfWork,
    eventBus
  });
  const updatePartnerProfileCmd = new UpdatePartnerProfileCommand({
    partnerRepo,
    caseActivityRepo,
    unitOfWork,
    eventBus
  });
  const getPartnerByIdCmd = new GetPartnerByIdQuery({ partnerRepo });
  const getPartnerHierarchyByIdCmd = new GetPartnerHierarchyByIdQuery({ partnerRepo, partnerAnalyticsRepo });
  const getPartnerReferralStatsCmd = new GetPartnerReferralStatsQuery({ partnerRepo, partnerAnalyticsRepo });
  const getPartnerCatalogsCmd = new GetPartnerCatalogsQuery({ partnerRepo });

  // ── Interface ────────────────────────────────────────────────────────
  const controller = new PartnerController({
    getAllPartnersCmd,
    getPartnerByIdCmd,
    getPartnerHierarchyByIdCmd,
    getPartnerReferralStatsCmd,
    getPartnerCatalogsCmd,
    createPartnerCmd,
    updatePartnerCmd,
    deletePartnerCmd,
    bulkDeletePartnerCmd,
    updatePartnerOrganizationCmd,
    updatePartnerContactCmd,
    updatePartnerProfileCmd
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createPartnerRouter({ controller, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
