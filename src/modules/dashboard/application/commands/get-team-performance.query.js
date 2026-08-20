export class GetTeamPerformanceQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, timeframe }) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeframe);

    const team = await this._repo.getTeamPerformance({ organizationId, startDate, endDate });
    return {
      timeframe: `${timeframe} days`,
      organizationUsers: team.map((organizationUser) => ({
        ...organizationUser,
        leadsCreated: organizationUser.user?.createdLeads?.length ?? 0,
        casesAssigned: organizationUser.user?.assignedCases?.length ?? 0
      }))
    };
  }
}
