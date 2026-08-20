import { CommonRepository } from './infrastructure/common.repository.js';
import { SearchRepository } from './infrastructure/search.repository.js';
import { FileRepository } from './infrastructure/file.repository.js';

import { GetStatesQuery } from './application/commands/get-states.query.js';
import { GetCountriesQuery } from './application/commands/get-countries.query.js';
import { GetActivityTypesQuery } from './application/commands/get-activity-types.query.js';
import { GlobalSearchCommand } from './application/commands/global-search.command.js';
import { GetSystemInfoQuery } from './application/commands/get-system-info.query.js';
import { GetReferralSourcesQuery } from './application/commands/get-referral-sources.query.js';
import { GetMarketingChannelsQuery } from './application/commands/get-marketing-channels.query.js';
import { GetFileCategoriesQuery } from './application/commands/get-file-categories.query.js';
import { GetLeadStatusesQuery } from './application/commands/get-lead-statuses.query.js';
import { GetCaseStatusesQuery } from './application/commands/get-case-statuses.query.js';
import { GetInjuryTypesQuery } from './application/commands/get-injury-types.query.js';
import { GetPracticeAreasQuery } from './application/commands/get-practice-areas.query.js';
import { GetMedicalPracticeAreasQuery } from './application/commands/get-medical-practice-areas.query.js';
import { UploadFileCommand } from './application/commands/upload-file.command.js';
import { UploadFileToS3Command } from './application/commands/upload-file-to-s3.command.js';
import { GetUploadJobStatusQuery } from './application/commands/get-upload-job-status.query.js';
import { UploadLeadCommand } from './application/commands/upload-lead.command.js';
import { UploadCaseCommand } from './application/commands/upload-case.command.js';
import { UploadPartnerCommand } from './application/commands/upload-partner.command.js';
import { UploadClinicCommand } from './application/commands/upload-clinic.command.js';
import { DeleteFileCommand } from './application/commands/delete-file.command.js';
import { ValidateEmailCommand } from './application/commands/validate-email.command.js';
import { ValidatePhoneCommand } from './application/commands/validate-phone.command.js';
import { MarkAllNotificationsReadCommand } from './application/commands/mark-notifications-read.command.js';
import { ProxyFileCommand } from './application/commands/proxy-file.command.js';
import { createLeadReadFacade } from '../lead/application/lead-read.facade.js';
import { createLeadUploadFacade } from '../lead/application/lead-upload.facade.js';
import { createCaseActivitySupportFacade } from '../case/application/case-activity-support.facade.js';
import { createCaseReadFacade } from '../case/application/case-read.facade.js';
import { createCaseUploadFacade } from '../case/application/case-upload.facade.js';
import { createPartnerReadFacade } from '../partner/application/partner-read.facade.js';
import { createPartnerUploadFacade } from '../partner/application/partner-upload.facade.js';
import { createClinicReadFacade } from '../clinic/application/clinic-read.facade.js';
import { createClinicUploadFacade } from '../clinic/application/clinic-upload.facade.js';

import { CommonController } from './interface/common.controller.js';
import { FileController } from './interface/file.controller.js';
import { ImportController } from './interface/import.controller.js';
import { createCommonRouter } from './interface/common.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';
import { getS3File } from '../../shared/infrastructure/storage/upload.service.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { ENV } from '../../shared/infrastructure/config/env.js';
import { S3UploadProducer } from '../../shared/infrastructure/queue/producers/s3-upload.producer.js';

export function createCommonModule({ prisma, redisClient, verifyToken }) {
  const unitOfWork = new UnitOfWork({ prisma });

  const commonRepo = new CommonRepository({ prisma });
  const searchRepo = new SearchRepository({ prisma });
  const fileRepo = new FileRepository({ prisma });

  const { leadRepo, leadContactRepo } = createLeadUploadFacade({ prisma });
  const { caseRepo, caseWriteSupportRepo } = createCaseUploadFacade({ prisma });
  const { caseActivityRepo } = createCaseActivitySupportFacade({ prisma });
  const { partnerRepo } = createPartnerUploadFacade({ prisma });
  const { clinicRepo } = createClinicUploadFacade({ prisma });

  const s3UploadProducer = new S3UploadProducer();

  const getStatesQuery = new GetStatesQuery();
  const getCountriesQuery = new GetCountriesQuery();
  const getActivityTypesQuery = new GetActivityTypesQuery();
  const { getLeadHierarchyByIdQuery } = createLeadReadFacade({ prisma });
  const { getCaseHierarchyQuery } = createCaseReadFacade({ prisma });
  const { getPartnerHierarchyByIdQuery } = createPartnerReadFacade({ prisma });
  const { getClinicByIdQuery } = createClinicReadFacade({ prisma });
  const globalSearchCommand = new GlobalSearchCommand({
    searchRepo,
    commonRepo,
    getLeadHierarchyByIdQuery,
    getCaseHierarchyQuery,
    getPartnerHierarchyByIdQuery,
    getClinicByIdQuery
  });
  const getSystemInfoQuery = new GetSystemInfoQuery({ stage: ENV.STAGE?.toLowerCase() || 'dev' });
  const getReferralSourcesQuery = new GetReferralSourcesQuery({ referralSourceRepository: commonRepo });
  const getMarketingChannelsQuery = new GetMarketingChannelsQuery({ leadMarketingChannelRepository: commonRepo });
  const getFileCategoriesQuery = new GetFileCategoriesQuery({ commonRepository: commonRepo });
  const getLeadStatusesQuery = new GetLeadStatusesQuery({ commonRepository: commonRepo });
  const getCaseStatusesQuery = new GetCaseStatusesQuery({ commonRepository: commonRepo });
  const getInjuryTypesQuery = new GetInjuryTypesQuery({ commonRepository: commonRepo });
  const getPracticeAreasQuery = new GetPracticeAreasQuery({ commonRepository: commonRepo });
  const getMedicalPracticeAreasQuery = new GetMedicalPracticeAreasQuery({ commonRepository: commonRepo });
  const uploadFileCommand = new UploadFileCommand({ fileRepo, baseUrl: ENV.BASE_URL });
  const uploadFileToS3Command = new UploadFileToS3Command({ s3UploadQueue: s3UploadProducer });
  const getUploadJobStatusQuery = new GetUploadJobStatusQuery({ s3UploadQueue: s3UploadProducer });
  const uploadLeadCommand = new UploadLeadCommand({ leadRepo, leadContactRepo, caseActivityRepo, unitOfWork });
  const uploadCaseCommand = new UploadCaseCommand({ caseRepo, caseWriteSupportRepo, caseActivityRepo, unitOfWork });
  const uploadPartnerCommand = new UploadPartnerCommand({ partnerRepo, caseActivityRepo, unitOfWork });
  const uploadClinicCommand = new UploadClinicCommand({ clinicRepo, unitOfWork });
  const deleteFileCommand = new DeleteFileCommand({ fileRepo });
  const validateEmailCommand = new ValidateEmailCommand({ searchRepo });
  const validatePhoneCommand = new ValidatePhoneCommand({ searchRepo });
  const markNotificationsReadCommand = new MarkAllNotificationsReadCommand({ commonRepo });
  const proxyFileCommand = new ProxyFileCommand({
    getS3File,
    bucketName: ENV.AWS_BUCKET_NAME,
    awsRegion: ENV.AWS_REGION
  });

  const controller = new CommonController({
    getStatesQuery,
    getCountriesQuery,
    getActivityTypesQuery,
    globalSearchCommand,
    getSystemInfoQuery,
    validateEmailCommand,
    validatePhoneCommand,
    markNotificationsReadCommand,
    getReferralSourcesQuery,
    getMarketingChannelsQuery,
    getFileCategoriesQuery,
    getLeadStatusesQuery,
    getCaseStatusesQuery,
    getInjuryTypesQuery,
    getPracticeAreasQuery,
    getMedicalPracticeAreasQuery
  });

  const fileController = new FileController({
    uploadFileCommand,
    uploadFileToS3Command,
    getUploadJobStatusQuery,
    deleteFileCommand,
    proxyFileCommand
  });

  const importController = new ImportController({
    uploadLeadCommand,
    uploadCaseCommand,
    uploadPartnerCommand,
    uploadClinicCommand
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createCommonRouter({ controller, fileController, importController, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
