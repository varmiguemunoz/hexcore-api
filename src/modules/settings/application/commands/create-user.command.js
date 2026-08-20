import {
  NoOrganizationError,
  NoRolesExistError,
  AdminRequiredError,
  UserAlreadyExistsError,
  UserBelongsToAnotherOrgError,
  CognitoOperationError
} from '../../domain/settings.errors.js';
import { SettingsEvents } from '../../domain/settings.events.js';
import crypto from 'crypto';
import {
  isManagerOrAbove,
  getRoleLabelByKey,
  mapLegacyRoleToCanonical,
  normalizeRoleKey
} from '../../../../shared/constants/rbac.roles.js';

export class CreateUserCommand {
  constructor({
    settingsRepo,
    unitOfWork,
    cognitoInvite,
    cognitoDeleteUnverified,
    cognitoFindByEmail,
    redisClient,
    eventBus
  }) {
    this._settingsRepo = settingsRepo;
    this._unitOfWork = unitOfWork;
    this._cognitoInvite = cognitoInvite;
    this._cognitoDeleteUnverified = cognitoDeleteUnverified;
    this._cognitoFindByEmail = cognitoFindByEmail;
    this._redisClient = redisClient;
    this._eventBus = eventBus;
  }

  async execute({
    organizationId,
    createdBy,
    firstName,
    lastName,
    email,
    roleKey,
    role,
    phone,
    sendInvite = true,
    status
  }) {
    if (!organizationId) throw new NoOrganizationError();

    const resolvedRoleKey = mapLegacyRoleToCanonical(roleKey || role, null);
    if (!resolvedRoleKey) {
      throw new NoRolesExistError('Invalid role selection. Use roleKey owner|manager|member|viewer.');
    }

    const orgRole = await this._settingsRepo.findRole({ where: { organizationId, name: resolvedRoleKey } });
    if (!orgRole) throw new NoRolesExistError(`Role '${resolvedRoleKey}' is not configured for this organization.`);

    const roleIdToUse = orgRole.id;

    if (sendInvite && createdBy) {
      const inviterMembership = await this._settingsRepo.findOrgUserWithRole({ userId: createdBy, organizationId });
      const inviterRoleKey = normalizeRoleKey(inviterMembership?.role?.name);
      if (!isManagerOrAbove(inviterRoleKey)) {
        throw new AdminRequiredError('Only owner or manager can send invitation links.');
      }
    }

    let cognitoUserId = null;
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const existingUser = await this._settingsRepo.findUserByEmail(email, { transaction });
      let userToReturn;
      const inviteToken = sendInvite ? crypto.randomBytes(32).toString('hex') : null;

      if (existingUser) {
        if (existingUser.status === 'active' || existingUser.status === 'pending') throw new UserAlreadyExistsError();

        const userStatus = sendInvite ? 'pending' : status || existingUser.status || 'active';

        await this._settingsRepo.updateUser(
          {
            firstName,
            lastName,
            phone,
            status: userStatus
          },
          { where: { id: existingUser.id }, transaction }
        );

        const existingOrgUser = await this._settingsRepo.findOrgUser(
          { where: { userId: existingUser.id, organizationId } },
          { transaction }
        );

        if (!existingOrgUser) {
          await this._settingsRepo.createOrgUser(
            {
              userId: existingUser.id,
              organizationId,
              roleId: roleIdToUse,
              inviteStatus: sendInvite ? 'pending' : 'accepted'
            },
            { transaction }
          );
        } else {
          await this._settingsRepo.updateOrgUser(
            { roleId: roleIdToUse, inviteStatus: sendInvite ? 'pending' : existingOrgUser.inviteStatus || 'accepted' },
            { where: { userId: existingUser.id, organizationId }, transaction }
          );
        }

        userToReturn = await this._settingsRepo.findUserById(existingUser.id, { transaction });
        cognitoUserId = userToReturn?.cognitoUserId ?? existingUser.cognitoUserId ?? null;
      } else {
        const userStatus = sendInvite ? 'pending' : status || 'pending';
        const tempCognitoUserId = `pending_${crypto.randomBytes(16).toString('hex')}`;

        userToReturn = await this._settingsRepo.createUser(
          {
            cognitoUserId: tempCognitoUserId,
            firstName,
            lastName,
            email,
            phone,
            status: userStatus
          },
          { transaction }
        );

        await this._settingsRepo.createOrgUser(
          {
            userId: userToReturn.id,
            organizationId,
            roleId: roleIdToUse,
            inviteStatus: sendInvite ? 'pending' : 'accepted'
          },
          { transaction }
        );

        let inviterName = 'an administrator';
        if (createdBy) {
          const inviter = await this._settingsRepo.findUserById(createdBy, { transaction });
          if (inviter) inviterName = `${inviter.firstName} ${inviter.lastName}`;
        }

        let existingCognitoUser = null;
        if (this._cognitoFindByEmail) {
          existingCognitoUser = await this._cognitoFindByEmail(email);
        }

        let cognitoResponse;
        if (existingCognitoUser?.cognitoUserId) {
          // User is already in Cognito. Find their local DB record (if any) and check orgs.
          const localUser = await this._settingsRepo.findUserByEmail(email, { transaction });
          if (localUser) {
            const otherOrgMembership = await this._settingsRepo.findOrgUser({
              where: { userId: localUser.id, organizationId: { not: organizationId } }
            });
            if (otherOrgMembership) {
              throw new UserBelongsToAnotherOrgError();
            }
          }
          // User exists in Cognito but has no other-org membership — allow the invite.
          cognitoResponse = { cognitoUserId: existingCognitoUser.cognitoUserId };
        } else {
          cognitoResponse = await this._cognitoInvite(email, `${firstName} ${lastName}`, String(roleIdToUse), {
            adminId: String(createdBy),
            isInvited: String(true),
            inviteToken,
            inviterName
          });
        }

        if (cognitoResponse?.success === false) throw new CognitoOperationError(cognitoResponse.message);

        cognitoUserId =
          cognitoResponse?.data?.userSub ??
          cognitoResponse?.data?.cognitoUserId ??
          cognitoResponse?.cognitoUserId ??
          cognitoResponse?.userSub ??
          null;

        if (!cognitoUserId) throw new CognitoOperationError('Cognito did not return a user identifier');

        await this._settingsRepo.updateUser({ cognitoUserId }, { where: { id: userToReturn.id }, transaction });
        userToReturn.cognitoUserId = cognitoUserId;
      }

      if (sendInvite && inviteToken) {
        await this._redisClient.set(
          `USER_INVITATION_${inviteToken}`,
          JSON.stringify({ userId: userToReturn.id, email: userToReturn.email, organizationId, cognitoUserId }),
          'EX',
          7 * 24 * 60 * 60
        );
      }

      await this._settingsRepo.createActivity(
        {
          organizationId,
          action: 'user_created',
          description: `User ${firstName} ${lastName} was ${sendInvite ? 'invited' : 'created'}`,
          entityType: 'user',
          entityId: userToReturn.id,
          userId: createdBy
        },
        { transaction }
      );

      __eventsToPublish.push(SettingsEvents.userCreated(userToReturn.id, organizationId, sendInvite));

      return {
        user: {
          id: userToReturn.id,
          firstName: userToReturn.firstName,
          lastName: userToReturn.lastName,
          email: userToReturn.email,
          roleId: roleIdToUse,
          roleKey: resolvedRoleKey,
          roleLabel: getRoleLabelByKey(resolvedRoleKey),
          role: getRoleLabelByKey(resolvedRoleKey),
          phone: userToReturn.phone,
          department: null,
          status: userToReturn.status,
          avatarS3Key: userToReturn.avatarS3Key ?? null,
          logo: userToReturn.avatarS3Key ?? null,
          updatedAt: userToReturn.updatedAt,
          createdAt: userToReturn.createdAt
        },
        inviteToken
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
