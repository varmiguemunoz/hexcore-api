export class GetCaseOutcomeAnalyticsQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, timeframe }) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeframe);

    const data = await this._repo.getCaseOutcomeAnalytics({ organizationId, startDate, endDate });
    return {
      timeframe: `${timeframe} days`,
      outcomes: data.map((item) => ({
        ...item,
        avgAmountPaid: Number(item.avgAmountPaid ?? 0),
        totalAmountPaid: Number(item.totalAmountPaid ?? 0)
      }))
    };
  }
}
