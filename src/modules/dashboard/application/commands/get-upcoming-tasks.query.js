export class GetUpcomingTasksQuery {
  constructor({ dashboardRepo }) {
    this._repo = dashboardRepo;
  }

  async execute({ organizationId, userId, limit }) {
    return this._repo.findUpcomingTasks({ organizationId, userId, limit });
  }
}
