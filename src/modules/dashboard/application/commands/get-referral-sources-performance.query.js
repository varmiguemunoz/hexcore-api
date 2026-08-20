export class GetReferralSourcesPerformanceQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, timeframe }) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeframe);

    const data = await this._repo.getReferralSourcesPerformance({ organizationId, startDate, endDate });
    return { timeframe: `${timeframe} days`, referralSources: data };
  }
}
