export class GetRevenueTrendsQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, timeframe }) {
    const trends = [];
    for (let i = timeframe - 1; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

      const revenue = await this._repo.sumRevenueForMonth(organizationId, monthStart, monthEnd);
      trends.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        revenue: parseFloat(revenue),
        date: monthStart.toISOString().split('T')[0]
      });
    }
    return { timeframe: `${timeframe} months`, trends };
  }
}
