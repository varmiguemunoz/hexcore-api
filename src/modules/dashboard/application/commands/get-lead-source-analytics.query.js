export class GetLeadSourceAnalyticsQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, timeframe }) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeframe);

    const data = await this._repo.getLeadSourceAnalytics({ organizationId, startDate, endDate });
    return {
      timeframe: `${timeframe} days`,
      sources: data.map((item) => ({
        ...item,
        conversionRate: item.count > 0 ? Number(((item.converted / item.count) * 100).toFixed(1)) : 0
      }))
    };
  }
}
