export class DashboardController {
  constructor({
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
  }) {
    this._getDashboardStats = getDashboardStatsCmd;
    this._getRecentActivity = getRecentActivityCmd;
    this._getQuickActions = getQuickActionsCmd;
    this._getLeadsPipeline = getLeadsPipelineChartCmd;
    this._getCasesStatus = getCasesStatusChartCmd;
    this._getRevenueTrends = getRevenueTrendsCmd;
    this._getReferralSources = getReferralSourcesPerformanceCmd;
    this._getTeamPerformance = getTeamPerformanceCmd;
    this._getUpcomingTasks = getUpcomingTasksCmd;
    this._getNotifications = getNotificationsCmd;
    this._markNotificationRead = markNotificationReadCmd;
    this._getConversionFunnel = getConversionFunnelCmd;
    this._getLeadSourceAnalytics = getLeadSourceAnalyticsCmd;
    this._getCaseOutcomeAnalytics = getCaseOutcomeAnalyticsCmd;
    this._exportDashboardData = exportDashboardDataCmd;

    for (const m of [
      'getDashboardStats',
      'getRecentActivity',
      'getQuickActions',
      'getLeadsPipelineChart',
      'getCasesStatusChart',
      'getRevenueTrends',
      'getReferralSourcesPerformance',
      'getTeamPerformance',
      'getUpcomingTasks',
      'getNotifications',
      'markNotificationRead',
      'getConversionFunnel',
      'getLeadSourceAnalytics',
      'getCaseOutcomeAnalytics',
      'exportDashboardData'
    ])
      this[m] = this[m].bind(this);
  }

  async getDashboardStats(request, reply) {
    const data = await this._getDashboardStats.execute({ organizationId: request.redisData.organizationId });
    return reply.code(200).send({ success: true, data });
  }

  async getRecentActivity(request, reply) {
    const data = await this._getRecentActivity.execute({
      organizationId: request.redisData.organizationId,
      limit: parseInt(request.query.limit) || 10
    });
    return reply.code(200).send({ success: true, data });
  }

  async getQuickActions(request, reply) {
    const data = await this._getQuickActions.execute({ roleKey: request.redisData.roleKey });
    return reply.code(200).send({ success: true, data });
  }

  async getLeadsPipelineChart(request, reply) {
    const data = await this._getLeadsPipeline.execute({
      organizationId: request.redisData.organizationId,
      timeframe: parseInt(request.query.timeframe) || 30
    });
    return reply.code(200).send({ success: true, data });
  }

  async getCasesStatusChart(request, reply) {
    const data = await this._getCasesStatus.execute({
      organizationId: request.redisData.organizationId,
      timeframe: parseInt(request.query.timeframe) || 30
    });
    return reply.code(200).send({ success: true, data });
  }

  async getRevenueTrends(request, reply) {
    const data = await this._getRevenueTrends.execute({
      organizationId: request.redisData.organizationId,
      timeframe: parseInt(request.query.timeframe) || 12
    });
    return reply.code(200).send({ success: true, data });
  }

  async getReferralSourcesPerformance(request, reply) {
    const data = await this._getReferralSources.execute({
      organizationId: request.redisData.organizationId,
      timeframe: parseInt(request.query.timeframe) || 30
    });
    return reply.code(200).send({ success: true, data });
  }

  async getTeamPerformance(request, reply) {
    const data = await this._getTeamPerformance.execute({
      organizationId: request.redisData.organizationId,
      timeframe: parseInt(request.query.timeframe) || 30
    });
    return reply.code(200).send({ success: true, data });
  }

  async getUpcomingTasks(request, reply) {
    const data = await this._getUpcomingTasks.execute({
      organizationId: request.redisData.organizationId,
      userId: request.redisData.userId,
      limit: parseInt(request.query.limit) || 10
    });
    return reply.code(200).send({ success: true, data });
  }

  async getNotifications(request, reply) {
    const data = await this._getNotifications.execute({
      organizationId: request.redisData.organizationId,
      userId: request.redisData.userId,
      limit: parseInt(request.query.limit) || 20,
      unreadOnly: request.query.unreadOnly === 'true'
    });
    return reply.code(200).send({ success: true, data });
  }

  async markNotificationRead(request, reply) {
    await this._markNotificationRead.execute({
      notificationId: request.params.id,
      organizationId: request.redisData.organizationId,
      userId: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Notification marked as read' });
  }

  async getConversionFunnel(request, reply) {
    const data = await this._getConversionFunnel.execute({
      organizationId: request.redisData.organizationId,
      timeframe: parseInt(request.query.timeframe) || 30
    });
    return reply.code(200).send({ success: true, data });
  }

  async getLeadSourceAnalytics(request, reply) {
    const data = await this._getLeadSourceAnalytics.execute({
      organizationId: request.redisData.organizationId,
      timeframe: parseInt(request.query.timeframe) || 30
    });
    return reply.code(200).send({ success: true, data });
  }

  async getCaseOutcomeAnalytics(request, reply) {
    const data = await this._getCaseOutcomeAnalytics.execute({
      organizationId: request.redisData.organizationId,
      timeframe: parseInt(request.query.timeframe) || 90
    });
    return reply.code(200).send({ success: true, data });
  }

  async exportDashboardData(request, reply) {
    const data = await this._exportDashboardData.execute({
      organizationId: request.redisData.organizationId,
      format: request.query.format || 'json',
      timeframe: parseInt(request.query.timeframe) || 30
    });
    return reply.code(200).send({
      success: true,
      message: `Dashboard data exported in ${request.query.format || 'json'} format`,
      data
    });
  }
}
