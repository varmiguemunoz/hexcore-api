import {
  UserNotFoundInOrgError,
  AdminRequiredError,
  UserNotPendingError,
  CognitoOperationError
} from '../../domain/settings.errors.js';
import { SettingsEvents } from '../../domain/settings.events.js';
import crypto from 'crypto';
import { isManagerOrAbove, normalizeRoleKey } from '../../../../shared/constants/rbac.roles.js';

export class ResendUserInvitationCommand {
  constructor({
    settingsRepo,
    unitOfWork,
    cognitoDeleteUser,
    cognitoInvite,
    cognitoFindByEmail,
    redisClient,
    eventBus
  }) {
    this._settingsRepo = settingsRepo;
    this._unitOfWork = unitOfWork;
    this._cognitoDeleteUser = cognitoDeleteUser;
    this._cognitoInvite = cognitoInvite;
    this._cognitoFindByEmail = cognitoFindByEmail;
    this._redisClient = redisClient;
    this._eventBus = eventBus;
  }

  async execute({ targetUserId, organizationId, sentBy }) {
    let resender = null;
    if (sentBy) {
      const membership = await this._settingsRepo.findOrgUserWithUser({ userId: sentBy, organizationId });
      const senderRoleKey = normalizeRoleKey(membership?.role?.name);
      resender = membership?.user || null;

      if (!resender || !isManagerOrAbove(senderRoleKey)) {
        throw new AdminRequiredError('Only owner or manager can resend invitation links.');
      }
    }

    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const orgUser = await this._settingsRepo.findOrgUserWithUser(
        {
          userId: targetUserId,
          organizationId
        },
        { transaction }
      );

      if (!orgUser) throw new UserNotFoundInOrgError();

      if (orgUser.user.status !== 'pending') throw new UserNotPendingError();

      const inviteToken = crypto.randomBytes(32).toString('hex');

      const stream = this._redisClient.scanStream({ match: 'USER_INVITATION_*', count: 100 });
      let oldDeleted = false;

      for await (const keys of stream) {
        // TODO: Recheck this logic on the future for improve BigONotation
        if (oldDeleted) break;
        for (const key of keys) {
          const raw = await this._redisClient.get(key);
          if (raw) {
            try {
              const data = JSON.parse(raw);
              if (data.userId === targetUserId && data.organizationId === organizationId) {
                await this._redisClient.del(key);
                oldDeleted = true;
                break;
              }
            } catch {
              /* skip non-JSON keys */
            }
          }
        }
      }

      const inviterName = resender ? `${resender.firstName} ${resender.lastName}` : 'an administrator';
      const cognitoClientMetadata = {
        isInvited: String(true),
        inviteToken,
        inviterName
      };

      const cognitoProfile = this._cognitoFindByEmail ? await this._cognitoFindByEmail(orgUser.user.email) : null;

      let effectiveCognitoUserId = orgUser.user.cognitoUserId;

      if (!cognitoProfile || cognitoProfile.status === 'UNCONFIRMED') {
        if (cognitoProfile?.sub) {
          await this._cognitoDeleteUser(cognitoProfile.sub);
        }

        const fullName = `${orgUser.user.firstName} ${orgUser.user.lastName}`.trim();
        const roleId = String(orgUser.roleId ?? orgUser.role?.id ?? 'member');

        const cognitoResponse = await this._cognitoInvite(orgUser.user.email, fullName, roleId, {
          ...cognitoClientMetadata,
          adminId: String(sentBy ?? '')
        });

        if (cognitoResponse?.success === false) throw new CognitoOperationError(cognitoResponse.message);

        const newCognitoUserId =
          cognitoResponse?.data?.userSub ??
          cognitoResponse?.data?.cognitoUserId ??
          cognitoResponse?.cognitoUserId ??
          cognitoResponse?.userSub ??
          null;

        if (!newCognitoUserId) throw new CognitoOperationError('Cognito did not return a user identifier');

        await this._settingsRepo.updateUser(
          { cognitoUserId: newCognitoUserId },
          { where: { id: targetUserId }, transaction }
        );

        effectiveCognitoUserId = newCognitoUserId;
      }

      const redisPayload = JSON.stringify({
        userId: targetUserId,
        email: orgUser.user.email,
        organizationId,
        cognitoUserId: effectiveCognitoUserId
      });
      await this._redisClient.set(`USER_INVITATION_${inviteToken}`, redisPayload, 'EX', 7 * 24 * 60 * 60);

      await this._settingsRepo.createActivity(
        {
          organizationId,
          action: 'user_invitation_resent',
          description: `Invitation resent to ${orgUser.user.firstName} ${orgUser.user.lastName}`,
          entityType: 'user',
          entityId: targetUserId,
          userId: sentBy
        },
        { transaction }
      );

      __eventsToPublish.push(SettingsEvents.userInvitationResent(targetUserId, organizationId));

      return { inviteToken };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
