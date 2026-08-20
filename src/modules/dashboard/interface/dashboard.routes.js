import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { dashboardValidations } from './dashboard.validation.js';
import { PERMISSIONS } from '../../../shared/domain/permissions.constants.js';

export function createDashboardRouter({ controller, validateAuth, hasPermission }) {
  return async function dashboardRoutes(fastify) {
    // ── Core dashboard endpoints ─────────────────────────────────────────
    fastify.get('/stats', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_DASHBOARD)],
      handler: controller.getDashboardStats
    });
    fastify.get('/activity', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_DASHBOARD),
        validate(dashboardValidations.activityLimit)
      ],
      handler: controller.getRecentActivity
    });
    fastify.get('/quick-actions', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_DASHBOARD)],
      handler: controller.getQuickActions
    });

    // ── Chart and analytics endpoints ────────────────────────────────────
    fastify.get('/charts/leads-pipeline', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_DASHBOARD), validate(dashboardValidations.timeframe)],
      handler: controller.getLeadsPipelineChart
    });
    fastify.get('/charts/cases-status', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_DASHBOARD), validate(dashboardValidations.timeframe)],
      handler: controller.getCasesStatusChart
    });
    fastify.get('/charts/revenue-trends', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_DASHBOARD),
        validate(dashboardValidations.monthlyTimeframe)
      ],
      handler: controller.getRevenueTrends
    });
    fastify.get('/charts/referral-sources', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_DASHBOARD), validate(dashboardValidations.timeframe)],
      handler: controller.getReferralSourcesPerformance
    });
    fastify.get('/charts/team-performance', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_DASHBOARD), validate(dashboardValidations.timeframe)],
      handler: controller.getTeamPerformance
    });
    fastify.get('/charts/conversion-funnel', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_DASHBOARD), validate(dashboardValidations.timeframe)],
      handler: controller.getConversionFunnel
    });

    // ── Analytics endpoints ──────────────────────────────────────────────
    fastify.get('/analytics/lead-sources', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_DASHBOARD), validate(dashboardValidations.timeframe)],
      handler: controller.getLeadSourceAnalytics
    });
    fastify.get('/analytics/case-outcomes', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.VIEW_DASHBOARD), validate(dashboardValidations.timeframe)],
      handler: controller.getCaseOutcomeAnalytics
    });

    // ── Task and notification endpoints ──────────────────────────────────
    fastify.get('/tasks', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_DASHBOARD),
        validate(dashboardValidations.activityLimit)
      ],
      handler: controller.getUpcomingTasks
    });
    fastify.get('/notifications', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.VIEW_DASHBOARD),
        validate(dashboardValidations.notificationQuery)
      ],
      handler: controller.getNotifications
    });
    fastify.patch('/notifications/:id/read', {
      preHandler: [validateAuth, hasPermission(PERMISSIONS.UPDATE_NOTIFICATIONS)],
      handler: controller.markNotificationRead
    });

    // ── Export endpoint ──────────────────────────────────────────────────
    fastify.get('/export', {
      preHandler: [
        validateAuth,
        hasPermission(PERMISSIONS.EXPORT_DASHBOARD),
        validate(dashboardValidations.exportFormat)
      ],
      handler: controller.exportDashboardData
    });
  };
}
