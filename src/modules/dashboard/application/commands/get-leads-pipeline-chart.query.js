export class GetLeadsPipelineChartQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, timeframe }) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeframe);

    const pipeline = await this._repo.getLeadsPipeline({ organizationId, startDate, endDate });
    return { timeframe: `${timeframe} days`, pipeline };
  }
}
