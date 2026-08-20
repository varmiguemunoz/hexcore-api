export class ExportDashboardDataCommand {
  constructor({ getDashboardStatsCmd, getRecentActivityCmd, getLeadsPipelineChartCmd, getCasesStatusChartCmd }) {
    this._getStats = getDashboardStatsCmd;
    this._getActivity = getRecentActivityCmd;
    this._getPipeline = getLeadsPipelineChartCmd;
    this._getCases = getCasesStatusChartCmd;
  }

  async execute({ organizationId, format, timeframe }) {
    const [statistics, recentActivity, leadsPipeline, casesStatus] = await Promise.all([
      this._getStats.execute({ organizationId }),
      this._getActivity.execute({ organizationId, limit: 50 }),
      this._getPipeline.execute({ organizationId, timeframe }),
      this._getCases.execute({ organizationId, timeframe })
    ]);

    return {
      generatedAt: new Date().toISOString(),
      organizationId,
      timeframe: `${timeframe} days`,
      format,
      data: { statistics, recentActivity, leadsPipeline, casesStatus }
    };
  }
}
