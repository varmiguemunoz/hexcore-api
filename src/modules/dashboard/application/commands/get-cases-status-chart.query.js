export class GetCasesStatusChartQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, timeframe }) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeframe);

    const statusData = await this._repo.getCasesStatus({ organizationId, startDate, endDate });
    return { timeframe: `${timeframe} days`, cases: statusData };
  }
}
