import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { CheckConflictCommand } from './application/commands/check-conflict.command.js';
import { CreateAppointmentTypeCommand } from './application/commands/create-appointment-type.command.js';
import { CreateAppointmentCommand } from './application/commands/create-appointment.command.js';
import { CreateClinicLocationCommand } from './application/commands/create-clinic-location.command.js';
import { CreateProvidersCommand } from './application/commands/create-providers.command.js';
import { DeleteAppointmentCommand } from './application/commands/delete-appointment.command.js';
import { DeleteAppointmentTypeCommand } from './application/commands/delete-appointment-type.command.js';
import { DeleteClinicLocationCommand } from './application/commands/delete-clinic-location.command.js';
import { DeleteProvidersCommand } from './application/commands/delete-providers.command.js';
import { GetAppointmentByIdQuery } from './application/commands/get-appointment-by-id.query.js';
import { GetAppointmentTypesQuery } from './application/commands/get-appointment-types.query.js';
import { GetAppointmentsQuery } from './application/commands/get-appointments.query.js';
import { GetCalendarQuery } from './application/commands/get-calendar.query.js';
import { GetClinicLocationQuery } from './application/commands/get-clinic-locations.query.js';
import { GetProviderByIdQuery } from './application/commands/get-provider-by-id.query.js';
import { GetProvidersQuery } from './application/commands/get-providers.query.js';
import { RescheduleAppointmentCommand } from './application/commands/reschedule-appointment.command.js';
import { UpdateAppointmentStatusCommand } from './application/commands/update-appointment-status.command.js';
import { UpdateAppointmentTypeCommand } from './application/commands/update-appointment-type.command.js';
import { UpdateAppointmentCommand } from './application/commands/update-appointment.command.js';
import { UpdateClinicLocationCommand } from './application/commands/update-clinic-location.command.js';
import { UpdateProvidersCommand } from './application/commands/update-providers.command.js';
import { SchedulingConfigRepository } from './infrastructure/scheduling-config.repository.js';
import { SchedulingRepository } from './infrastructure/scheduling.repository.js';
import { SchedulingController } from './interface/scheduling.controller.js';
import { createSchedulingRouter } from './interface/scheduling.routes.js';

export function createSchedulingModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ──────────────────────────────────────────────────────────
  const unitOfWork = new UnitOfWork({ prisma });

  const schedulingRepo = new SchedulingRepository({ prisma });
  const schedulingConfigRepo = new SchedulingConfigRepository({ prisma });

  // ── Application ─────────────────────────────────────────────────────────────
  const createAppointmentCmd = new CreateAppointmentCommand({
    schedulingRepo,
    schedulingConfigRepo,
    unitOfWork,
    eventBus
  });
  const getAppointmentsCmd = new GetAppointmentsQuery({ schedulingRepo });
  const getAppointmentByIdCmd = new GetAppointmentByIdQuery({ schedulingRepo });
  const updateAppointmentCmd = new UpdateAppointmentCommand({
    schedulingRepo,
    schedulingConfigRepo,
    unitOfWork,
    eventBus
  });
  const updateAppointmentStatusCmd = new UpdateAppointmentStatusCommand({ schedulingRepo, unitOfWork, eventBus });
  const rescheduleAppointmentCmd = new RescheduleAppointmentCommand({ schedulingRepo, unitOfWork, eventBus });
  const deleteAppointmentCmd = new DeleteAppointmentCommand({ schedulingRepo, unitOfWork, eventBus });
  const getCalendarCmd = new GetCalendarQuery({ schedulingRepo });
  const checkConflictCmd = new CheckConflictCommand({ schedulingRepo });
  const createClinicLocationCmd = new CreateClinicLocationCommand({ schedulingConfigRepo });
  const updateClinicLocationCmd = new UpdateClinicLocationCommand({ schedulingRepo, schedulingConfigRepo, unitOfWork });
  const deleteClinicLocationCmd = new DeleteClinicLocationCommand({ schedulingRepo, schedulingConfigRepo, unitOfWork });
  const getClinicLocationsCmd = new GetClinicLocationQuery({ schedulingConfigRepo });
  const getProvidersCmd = new GetProvidersQuery({ schedulingRepo });
  const getProviderByIdCmd = new GetProviderByIdQuery({ schedulingRepo });
  const createProviderCmd = new CreateProvidersCommand({ schedulingRepo, schedulingConfigRepo, unitOfWork });
  const updateProviderCmd = new UpdateProvidersCommand({ schedulingRepo, schedulingConfigRepo, unitOfWork });
  const deleteProviderCmd = new DeleteProvidersCommand({ schedulingRepo, unitOfWork });
  const getAppointmentTypesCmd = new GetAppointmentTypesQuery({ schedulingConfigRepo });
  const createAppointmentTypeCmd = new CreateAppointmentTypeCommand({ schedulingConfigRepo });
  const updateAppointmentTypeCmd = new UpdateAppointmentTypeCommand({
    schedulingRepo,
    schedulingConfigRepo,
    unitOfWork
  });
  const deleteAppointmentTypeCmd = new DeleteAppointmentTypeCommand({
    schedulingRepo,
    schedulingConfigRepo,
    unitOfWork
  });

  // ── Interface ───────────────────────────────────────────────────────────────
  const controller = new SchedulingController({
    createAppointmentCmd,
    getAppointmentsCmd,
    getAppointmentByIdCmd,
    updateAppointmentCmd,
    updateAppointmentStatusCmd,
    rescheduleAppointmentCmd,
    deleteAppointmentCmd,
    getCalendarCmd,
    checkConflictCmd,
    createClinicLocationCmd,
    updateClinicLocationCmd,
    deleteClinicLocationCmd,
    getClinicLocationsCmd,
    getProvidersCmd,
    getProviderByIdCmd,
    createProviderCmd,
    updateProviderCmd,
    deleteProviderCmd,
    getAppointmentTypesCmd,
    createAppointmentTypeCmd,
    updateAppointmentTypeCmd,
    deleteAppointmentTypeCmd
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createSchedulingRouter({ controller, validateAuth });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
