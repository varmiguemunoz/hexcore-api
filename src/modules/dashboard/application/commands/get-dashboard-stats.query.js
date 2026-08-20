export class GetDashboardStatsQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId }) {
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const [
      currentActiveLeads,
      currentActiveCases,
      lastMonthLeads,
      lastMonthCases,
      totalLeads,
      convertedLeads,
      monthlyRevenue,
      lastMonthRevenue
    ] = await Promise.all([
      this._repo.countActiveLeads(organizationId),
      this._repo.countActiveCases(organizationId),
      this._repo.countLeadsInPeriod(organizationId, lastMonthStart, lastMonthEnd),
      this._repo.countCasesInPeriod(organizationId, lastMonthStart, lastMonthEnd),
      this._repo.countLeadsSince(organizationId, currentMonthStart),
      this._repo.countConvertedLeadsSince(organizationId, currentMonthStart),
      this._repo.sumRevenueSince(organizationId, currentMonthStart),
      this._repo.sumRevenueInPeriod(organizationId, lastMonthStart, lastMonthEnd)
    ]);

    const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(2) : 0;
    const leadsChange =
      lastMonthLeads > 0 ? (((currentActiveLeads - lastMonthLeads) / lastMonthLeads) * 100).toFixed(1) : 0;
    const casesChange =
      lastMonthCases > 0 ? (((currentActiveCases - lastMonthCases) / lastMonthCases) * 100).toFixed(1) : 0;
    const revenueChange =
      lastMonthRevenue > 0 ? (((monthlyRevenue - lastMonthRevenue) / lastMonthRevenue) * 100).toFixed(1) : 0;

    return {
      activeLeads: {
        count: currentActiveLeads,
        changePercent: Math.abs(parseFloat(leadsChange)),
        changeDirection: parseFloat(leadsChange) >= 0 ? 'up' : 'down'
      },
      activeCases: {
        count: currentActiveCases,
        changePercent: Math.abs(parseFloat(casesChange)),
        changeDirection: parseFloat(casesChange) >= 0 ? 'up' : 'down'
      },
      conversionRate: { rate: parseFloat(conversionRate), changePercent: 0, changeDirection: 'up' },
      monthlyRevenue: {
        amount: parseFloat(monthlyRevenue),
        changePercent: Math.abs(parseFloat(revenueChange)),
        changeDirection: parseFloat(revenueChange) >= 0 ? 'up' : 'down',
        currency: 'USD'
      }
    };
  }
}
