import { DashboardRepository } from './infrastructure/dashboard.repository.js';

import { GetDashboardStatsQuery } from './application/commands/get-dashboard-stats.query.js';
import { GetRecentActivityQuery } from './application/commands/get-recent-activity.query.js';
import { GetQuickActionsQuery } from './application/commands/get-quick-actions.query.js';
import { GetLeadsPipelineChartQuery } from './application/commands/get-leads-pipeline-chart.query.js';
import { GetCasesStatusChartQuery } from './application/commands/get-cases-status-chart.query.js';
import { GetRevenueTrendsQuery } from './application/commands/get-revenue-trends.query.js';
import { GetReferralSourcesPerformanceQuery } from './application/commands/get-referral-sources-performance.query.js';
import { GetTeamPerformanceQuery } from './application/commands/get-team-performance.query.js';
import { GetUpcomingTasksQuery } from './application/commands/get-upcoming-tasks.query.js';
import { GetNotificationsQuery } from './application/commands/get-notifications.query.js';
import { MarkNotificationReadCommand } from './application/commands/mark-notification-read.command.js';
import { GetConversionFunnelQuery } from './application/commands/get-conversion-funnel.query.js';
import { GetLeadSourceAnalyticsQuery } from './application/commands/get-lead-source-analytics.query.js';
import { GetCaseOutcomeAnalyticsQuery } from './application/commands/get-case-outcome-analytics.query.js';
import { ExportDashboardDataCommand } from './application/commands/export-dashboard-data.command.js';

import { DashboardController } from './interface/dashboard.controller.js';
import { createDashboardRouter } from './interface/dashboard.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';

export function createDashboardModule({ prisma, redisClient, eventBus, verifyToken }) {
  // ── Infrastructure ───────────────────────────────────────────────────
  const dashboardRepo = new DashboardRepository({ prisma, redisClient });
  dashboardRepo.registerOn(eventBus);

  // ── Application ──────────────────────────────────────────────────────
  const getDashboardStatsCmd = new GetDashboardStatsQuery({ dashboardRepo });
  const getRecentActivityCmd = new GetRecentActivityQuery({ dashboardRepo });
  const getQuickActionsCmd = new GetQuickActionsQuery();
  const getLeadsPipelineChartCmd = new GetLeadsPipelineChartQuery({ dashboardRepo });
  const getCasesStatusChartCmd = new GetCasesStatusChartQuery({ dashboardRepo });
  const getRevenueTrendsCmd = new GetRevenueTrendsQuery({ dashboardRepo });
  const getReferralSourcesPerformanceCmd = new GetReferralSourcesPerformanceQuery({ dashboardRepo });
  const getTeamPerformanceCmd = new GetTeamPerformanceQuery({ dashboardRepo });
  const getUpcomingTasksCmd = new GetUpcomingTasksQuery({ dashboardRepo });
  const getNotificationsCmd = new GetNotificationsQuery({ dashboardRepo });
  const markNotificationReadCmd = new MarkNotificationReadCommand({ dashboardRepo });
  const getConversionFunnelCmd = new GetConversionFunnelQuery({ dashboardRepo });
  const getLeadSourceAnalyticsCmd = new GetLeadSourceAnalyticsQuery({ dashboardRepo });
  const getCaseOutcomeAnalyticsCmd = new GetCaseOutcomeAnalyticsQuery({ dashboardRepo });
  const exportDashboardDataCmd = new ExportDashboardDataCommand({
    getDashboardStatsCmd,
    getRecentActivityCmd,
    getLeadsPipelineChartCmd,
    getCasesStatusChartCmd
  });

  // ── Interface ────────────────────────────────────────────────────────
  const controller = new DashboardController({
    getDashboardStatsCmd,
    getRecentActivityCmd,
    getQuickActionsCmd,
    getLeadsPipelineChartCmd,
    getCasesStatusChartCmd,
    getRevenueTrendsCmd,
    getReferralSourcesPerformanceCmd,
    getTeamPerformanceCmd,
    getUpcomingTasksCmd,
    getNotificationsCmd,
    markNotificationReadCmd,
    getConversionFunnelCmd,
    getLeadSourceAnalyticsCmd,
    getCaseOutcomeAnalyticsCmd,
    exportDashboardDataCmd
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });
  const router = createDashboardRouter({ controller, validateAuth, hasPermission });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  return { plugin };
}
