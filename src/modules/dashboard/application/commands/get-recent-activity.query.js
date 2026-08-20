export class GetRecentActivityQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, limit }) {
    return this._repo.findRecentActivities({ organizationId, limit });
  }
}
