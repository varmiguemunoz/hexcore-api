import { UserNotFoundInOrgError, SelfDeletionError } from '../../domain/settings.errors.js';
import { SettingsEvents } from '../../domain/settings.events.js';

export class DeleteUserCommand {
  constructor({ settingsRepo, unitOfWork, cognitoDeleteUser, eventBus }) {
    this._settingsRepo = settingsRepo;
    this._unitOfWork = unitOfWork;
    this._cognitoDeleteUser = cognitoDeleteUser;
    this._eventBus = eventBus;
  }

  async execute({ targetUserId, organizationId, deletedBy }) {
    if (targetUserId === deletedBy) throw new SelfDeletionError();

    const __eventsToPublish = [];
    let cognitoUserId = null;
    let fullyDeleted = false;

    await this._unitOfWork.run(async (transaction) => {
      const orgUser = await this._settingsRepo.findOrgUserWithUser(
        { userId: targetUserId, organizationId },
        { transaction }
      );
      if (!orgUser) throw new UserNotFoundInOrgError();

      cognitoUserId = orgUser.user.cognitoUserId ?? null;

      await this._settingsRepo.deleteOrgUser({ where: { userId: targetUserId, organizationId }, transaction });

      const remainingMembership = await this._settingsRepo.findOrgUser({
        where: { userId: targetUserId },
        transaction
      });

      await this._settingsRepo.createActivity(
        {
          organizationId,
          action: 'user_removed',
          description: `User ${orgUser.user.firstName} ${orgUser.user.lastName} was removed from organization`,
          entityType: 'user',
          entityId: targetUserId,
          userId: deletedBy
        },
        { transaction }
      );

      if (!remainingMembership) {
        await this._settingsRepo.deleteUser({ where: { id: targetUserId }, transaction });
        fullyDeleted = true;
      }

      __eventsToPublish.push(SettingsEvents.userDeleted(targetUserId, organizationId));
    });

    if (fullyDeleted && cognitoUserId && this._cognitoDeleteUser) {
      await this._cognitoDeleteUser(cognitoUserId).catch(() => {});
    }

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }
  }
}
