import {
  UserNotFoundInOrgError,
  UserNotFoundError,
  PasswordRequiredError,
  NoRolesExistError
} from '../../domain/settings.errors.js';
import { SettingsEvents } from '../../domain/settings.events.js';
import {
  getRoleLabelByKey,
  mapLegacyRoleToCanonical,
  normalizeRoleKey
} from '../../../../shared/constants/rbac.roles.js';

const USER_UPDATE_FIELDS = ['firstName', 'lastName', 'email', 'phone', 'status', 'avatarS3Key'];

export class UpdateUserCommand {
  constructor({ settingsRepo, unitOfWork, eventBus, sessionAdapter, cognitoChangePassword }) {
    this._settingsRepo = settingsRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
    this._sessionAdapter = sessionAdapter;
    this._cognitoChangePassword = cognitoChangePassword;
  }

  async execute({ targetUserId, organizationId, updatedBy, password, currentPassword, accessToken, ...userFields }) {
    let shouldInvalidateSession = false;
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const orgUser = await this._settingsRepo.findOrgUserWithUser(
        { userId: targetUserId, organizationId },
        { transaction }
      );
      if (!orgUser) throw new UserNotFoundInOrgError();

      if (password) {
        if (!currentPassword) throw new PasswordRequiredError();
        const user = await this._settingsRepo.findUserById(targetUserId, { transaction });
        if (!user) throw new UserNotFoundError();
        await this._cognitoChangePassword(currentPassword, password, accessToken);
      }

      const updateFields = {};
      if (userFields.logo !== undefined && userFields.avatarS3Key === undefined) {
        userFields.avatarS3Key = userFields.logo;
      }
      const requestedRoleKey = mapLegacyRoleToCanonical(userFields.roleKey || userFields.role, null);
      let appliedRoleKey = normalizeRoleKey(orgUser.role?.name);
      let appliedRoleId = orgUser.roleId;

      USER_UPDATE_FIELDS.forEach((field) => {
        if (userFields[field] !== undefined) updateFields[field] = userFields[field];
      });

      if (requestedRoleKey) {
        // `active: true` removed from findRole where — Role does not have active field
        const requestedRole = await this._settingsRepo.findRole({
          where: { organizationId, name: requestedRoleKey },
          transaction
        });

        if (!requestedRole)
          throw new NoRolesExistError(`Role '${requestedRoleKey}' is not configured for this organization.`);

        await this._settingsRepo.updateOrgUser(
          { roleId: requestedRole.id },
          { where: { userId: targetUserId, organizationId }, transaction }
        );

        // `role` field removed from User — role is stored in OrganizationUser → Role
        appliedRoleKey = requestedRoleKey;
        appliedRoleId = requestedRole.id;
        shouldInvalidateSession = requestedRole.id !== orgUser.roleId;
      }

      if (Object.keys(updateFields).length > 0) {
        await this._settingsRepo.updateUser(updateFields, { where: { id: targetUserId }, transaction });
      }

      await this._settingsRepo.createActivity(
        {
          organizationId,
          action: 'user_updated',
          description: `User ${orgUser.user.firstName} ${orgUser.user.lastName} was updated`,
          entityType: 'user',
          entityId: targetUserId,
          userId: updatedBy
        },
        { transaction }
      );

      const updatedUser = await this._settingsRepo.findUserById(targetUserId, { transaction });

      __eventsToPublish.push(SettingsEvents.userUpdated(targetUserId, organizationId, Object.keys(updateFields)));

      return {
        user: {
          id: updatedUser.id,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          email: updatedUser.email,
          roleId: appliedRoleId,
          roleKey: appliedRoleKey,
          roleLabel: getRoleLabelByKey(appliedRoleKey),
          role: getRoleLabelByKey(appliedRoleKey),
          phone: updatedUser.phone,
          department: null,
          status: updatedUser.status,
          avatarS3Key: updatedUser.avatarS3Key ?? null,
          logo: updatedUser.avatarS3Key ?? null,
          updatedAt: updatedUser.updatedAt
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    if (shouldInvalidateSession && this._sessionAdapter?.deleteSessionsByUserId) {
      await this._sessionAdapter.deleteSessionsByUserId(targetUserId);
    }

    return result;
  }
}
