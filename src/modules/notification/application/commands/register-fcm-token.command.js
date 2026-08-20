import { UserNotFoundError, InvalidFCMTokenError } from '../../domain/notification.errors.js';

export class RegisterFCMTokenCommand {
  constructor({ notificationRepo }) {
    this._repo = notificationRepo;
  }

  async execute({ userId, fcmToken }) {
    if (!fcmToken || fcmToken.trim() === '') throw new InvalidFCMTokenError();
    const user = await this._repo.findUserById(userId);
    if (!user) throw new UserNotFoundError();
    await this._repo.updateUserFCMToken(userId, fcmToken);
  }
}
