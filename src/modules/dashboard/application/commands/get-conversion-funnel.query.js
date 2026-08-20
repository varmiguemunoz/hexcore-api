export class GetConversionFunnelQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, timeframe }) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeframe);

    const [totalLeads, qualifiedLeads, convertedLeads, closedCases] = await Promise.all([
      this._repo.countLeadsInRange(organizationId, startDate, endDate),
      this._repo.countQualifiedLeadsInRange(organizationId, startDate, endDate),
      this._repo.countConvertedLeadsInRange(organizationId, startDate, endDate),
      this._repo.countClosedCasesInRange(organizationId, startDate, endDate)
    ]);

    return {
      timeframe: `${timeframe} days`,
      funnel: [
        { stage: 'Leads', count: totalLeads, percentage: 100 },
        {
          stage: 'Qualified',
          count: qualifiedLeads,
          percentage: totalLeads > 0 ? ((qualifiedLeads / totalLeads) * 100).toFixed(1) : 0
        },
        {
          stage: 'Converted',
          count: convertedLeads,
          percentage: totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(1) : 0
        },
        {
          stage: 'Closed',
          count: closedCases,
          percentage: totalLeads > 0 ? ((closedCases / totalLeads) * 100).toFixed(1) : 0
        }
      ]
    };
  }
}
