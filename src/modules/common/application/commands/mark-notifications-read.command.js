export class MarkAllNotificationsReadCommand {
  constructor({ commonRepo }) {
    this._commonRepo = commonRepo;
  }

  async execute({ organizationId, userId }) {
    const updatedCount = await this._commonRepo.markAllNotificationsRead({ organizationId, userId });

    return {
      updatedCount
    };
  }
}
