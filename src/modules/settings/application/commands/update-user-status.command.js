import { UserNotFoundInOrgError } from '../../domain/settings.errors.js';
import { SettingsEvents } from '../../domain/settings.events.js';

export class UpdateUserStatusCommand {
  constructor({ settingsRepo, unitOfWork, eventBus }) {
    this._settingsRepo = settingsRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ targetUserId, organizationId, status, reason, updatedBy }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const orgUser = await this._settingsRepo.findOrgUserWithUser(
        {
          userId: targetUserId,
          organizationId
        },
        { transaction }
      );

      if (!orgUser) {
        throw new UserNotFoundInOrgError();
      }

      const oldStatus = orgUser.user.status;

      await this._settingsRepo.updateUser({ status }, { where: { id: targetUserId }, transaction });

      // Activity log
      await this._settingsRepo.createActivity(
        {
          organizationId,
          action: 'user_status_changed',
          description: `Status of ${orgUser.user.firstName} ${orgUser.user.lastName} changed from ${oldStatus} to ${status}${reason ? `. Reason: ${reason}` : ''}`,
          entityType: 'user',
          entityId: targetUserId,
          userId: updatedBy
        },
        { transaction }
      );

      // Return updated user
      const updatedUser = await this._settingsRepo.findUserById(targetUserId, { transaction });

      __eventsToPublish.push(SettingsEvents.userStatusChanged(targetUserId, organizationId, oldStatus, status));

      return {
        user: {
          id: updatedUser.id,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          email: updatedUser.email,
          status: updatedUser.status,
          updatedAt: updatedUser.updatedAt
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
