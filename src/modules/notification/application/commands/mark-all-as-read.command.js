export class MarkAllAsReadCommand {
  constructor({ notificationRepo }) {
    this._repo = notificationRepo;
  }

  async execute({ userId }) {
    const updatedCount = await this._repo.markAllAsRead(userId);
    return { updatedCount };
  }
}
