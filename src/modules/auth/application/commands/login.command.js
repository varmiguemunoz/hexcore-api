import {
  CognitoAuthChallengeError,
  CognitoConfigError,
  CognitoSignUpFailedError,
  MfaEnrollmentRequiredError,
  UserNotVerifiedError
} from '../../domain/auth.errors.js';
import { AuthEvents } from '../../domain/auth.events.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';
import { UserEntity } from '../../domain/user.entity.js';
import { RBAC_ROLE_DEFINITIONS, RBAC_ROLE_OWNER } from '../../../../shared/constants/rbac.roles.js';
import { getPermissionKeysForRole } from '../../../../shared/constants/rbac.role-permission-bundles.js';

export class LoginCommand {
  constructor({
    authRepository,
    organizationRepository,
    roleRepository,
    permissionRepository,
    identityProvider,
    sessionAdapter,
    mfaChallengeAdapter,
    unitOfWork,
    eventBus
  }) {
    this._authRepository = authRepository;
    this._organizationRepository = organizationRepository;
    this._roleRepository = roleRepository;
    this._permissionRepository = permissionRepository;
    this._identityProvider = identityProvider;
    this._sessionAdapter = sessionAdapter;
    this._mfaChallengeAdapter = mfaChallengeAdapter;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ email, password, deviceId }) {
    if (!email || !password) UserEntity.assertInvalidCredentials();
    const normalizedEmail = email.toLowerCase().trim();

    // 1. Resolve both sources in parallel.
    const [dbUser, cognitoProfile] = await Promise.all([
      this._authRepository
        .findActiveByEmail(normalizedEmail)
        .then((u) => u ?? this._authRepository.findByEmail(normalizedEmail)),
      this._identityProvider.findUserByEmail(normalizedEmail)
    ]);

    let cognitoUser;
    let user = dbUser;

    // 2. Neither exists → nothing to authenticate.
    if (!dbUser && !cognitoProfile) UserEntity.assertExists(null);

    // 3. Cognito only — validate password then auto-provision the DB record.
    if (!dbUser && cognitoProfile) {
      if (cognitoProfile.status !== 'CONFIRMED' || !cognitoProfile.emailVerified) {
        throw new UserNotVerifiedError();
      }

      // Validate password first — before provisioning anything.
      try {
        cognitoUser = await this._identityProvider.signInUser(normalizedEmail, password);
      } catch (error) {
        if (error instanceof CognitoAuthChallengeError || error instanceof CognitoConfigError) throw error;
        UserEntity.assertInvalidCredentials(error.message);
      }

      const cognitoUserId = cognitoProfile.cognitoUserId ?? cognitoProfile.sub ?? null;
      const firstName = (cognitoProfile.firstName || '').trim();
      const lastName = (cognitoProfile.lastName || '').trim();
      const companyName = (cognitoProfile.companyName || '').trim();

      const missingFields = [];
      if (!cognitoUserId) missingFields.push('cognitoUserId');
      if (!firstName) missingFields.push('firstName');
      if (!lastName) missingFields.push('lastName');
      if (!companyName) missingFields.push('companyName');

      if (missingFields.length > 0) {
        throw new CognitoSignUpFailedError(
          `Missing required Cognito attributes for auto-provisioning: ${missingFields.join(', ')}`
        );
      }

      const provisioned = await this._unitOfWork.run(async (transaction) => {
        const createdUser = await this._authRepository.create(
          { cognitoUserId, firstName, lastName, email: normalizedEmail },
          { transaction }
        );

        await this._authRepository.markVerified(createdUser.id, { transaction });
        createdUser.verify();

        const organization = await this._organizationRepository.create(
          {
            name: companyName,
            email: normalizedEmail,
            address: null,
            state: null,
            zipCode: null,
            ownerId: createdUser.id
          },
          { transaction }
        );

        const allPermissions = await this._permissionRepository.findAllPermissions({ transaction });
        const permissionIdByKey = new Map(allPermissions.map((permission) => [permission.key, permission.id]));
        const rolesByKey = new Map();

        for (const definition of RBAC_ROLE_DEFINITIONS) {
          const createdRole = await this._roleRepository.createRole(
            {
              organizationId: organization.id,
              name: definition.key,
              description: definition.description,
              isDefault: definition.key === 'member',
              createdBy: createdUser.id
            },
            { transaction }
          );

          rolesByKey.set(definition.key, createdRole);

          const permissionAssignments = getPermissionKeysForRole(definition.key)
            .map((permissionKey) => permissionIdByKey.get(permissionKey))
            .filter(Boolean)
            .map((permissionId) => ({
              roleId: createdRole.id,
              permissionId,
              grantedBy: createdUser.id
            }));

          if (permissionAssignments.length > 0) {
            await this._roleRepository.rolePermissionBulkCreate(permissionAssignments, { transaction });
          }
        }

        const ownerRole = rolesByKey.get(RBAC_ROLE_OWNER);

        await this._organizationRepository.createOrgUser(
          {
            organizationId: organization.id,
            userId: createdUser.id,
            roleId: ownerRole.id,
            inviteStatus: 'accepted',
            invitedBy: createdUser.id
          },
          { transaction }
        );

        return { user: createdUser, organization };
      });

      user = provisioned.user;
      await this._eventBus.publish(AuthEvents.companySetup(user, provisioned.organization));
    }

    // 4. DB only — create the Cognito record using the provided password, then sign in below.
    if (dbUser && !cognitoProfile) {
      const orgContext = await this._authRepository.findPrimaryOrgContext(dbUser.id);
      const companyName = orgContext?.organizationData?.companyName ?? '';
      const roleKey = orgContext?.roleKey ?? RBAC_ROLE_OWNER;
      const fullName = `${dbUser.firstName} ${dbUser.lastName}`.trim();

      let cognitoUserId;

      try {
        ({ cognitoUserId } = await this._identityProvider.signUpUser(
          normalizedEmail,
          fullName,
          dbUser.firstName,
          dbUser.lastName,
          roleKey,
          'Administration',
          password,
          companyName
        ));
      } catch (err) {
        if (err instanceof CognitoSignUpFailedError && err.statusCode === 409) {
          const existing = await this._identityProvider.findUserByEmail(normalizedEmail);
          if (existing) cognitoUserId = existing.cognitoUserId ?? existing.sub ?? null;
        } else {
          throw err;
        }
      }

      // Auto-confirm so no verification email is sent — the user is already known to us.
      await this._identityProvider.adminConfirmSignUp(normalizedEmail);

      if (cognitoUserId) {
        await this._authRepository.updateUser({ id: dbUser.id }, { cognitoUserId });
      }
    }

    // ── From here on the user is guaranteed to exist in both systems ──────────

    // 4.5. Both exist but Cognito user is UNCONFIRMED.
    // Since the DB record is the source of truth, admin-confirm rather than
    // bouncing the user — consistent with branch 4 (DB-only path).
    if (dbUser && cognitoProfile && cognitoProfile.status !== 'CONFIRMED' && dbUser.isActive) {
      await this._identityProvider.adminConfirmSignUp(normalizedEmail);
    }

    // 4.6. Sync cognito_user_id if Cognito returned a different sub than what
    // the DB has stored (e.g. the user re-registered after the old account was deleted).
    if (dbUser && cognitoProfile) {
      const cognitoSub = cognitoProfile.sub ?? cognitoProfile.cognitoUserId ?? null;
      if (cognitoSub && cognitoSub !== dbUser.cognitoUserId) {
        await this._authRepository.updateUser({ id: dbUser.id }, { cognitoUserId: cognitoSub });
      }
    }

    user.assertCanLogin();

    if (!cognitoUser) {
      try {
        cognitoUser = await this._identityProvider.signInUser(normalizedEmail, password);
      } catch (error) {
        if (error instanceof CognitoAuthChallengeError || error instanceof CognitoConfigError) throw error;
        UserEntity.assertInvalidCredentials(error.message);
      }
    }

    const {
      organizationId,
      roleId,
      roleKey,
      roleLabel,
      organizationData,
      permissions,
      mfaGracePeriodDays,
      mfaRequiredSince
    } = await this._authRepository.findPrimaryOrgContext(user.id);

    const cognitoRefreshToken = this._identityProvider.extractRefreshToken(cognitoUser);

    const orgContext = { organizationId, roleId, roleKey, roleLabel, permissions };

    if (user.mfaEnrolled) {
      const trusted = await this._mfaChallengeAdapter.isTrustedDevice(user.id, deviceId);

      if (!trusted) {
        const tempToken = await this._mfaChallengeAdapter.createPendingChallenge({
          userId: user.id,
          orgContext,
          cognitoRefreshToken
        });
        return AuthResponseMapper.toMfaChallengeRequiredResponse(tempToken);
      }

      const { token } = await this._sessionAdapter.createSession({
        userId: user.id,
        organizationId,
        roleId,
        roleKey,
        roleLabel,
        permissions,
        extra: { cognitoUser }
      });

      user.recordLogin();
      await this._authRepository.updateLastLogin(user.id);
      await this._eventBus.publish(AuthEvents.userLoggedIn(user, organizationId));

      return AuthResponseMapper.toLoginResponse({
        token,
        refreshToken: cognitoRefreshToken,
        user,
        organization: organizationData,
        permissions,
        roleKey,
        roleLabel
      });
    }

    try {
      const graceInfo = user.assertMfaEnrollmentRequired({ mfaGracePeriodDays, mfaRequiredSince });

      const { token } = await this._sessionAdapter.createSession({
        userId: user.id,
        organizationId,
        roleId,
        roleKey,
        roleLabel,
        permissions,
        extra: { cognitoUser }
      });

      const enrollmentToken = await this._mfaChallengeAdapter.createPendingEnrollment({
        userId: user.id,
        orgContext,
        cognitoRefreshToken
      });

      user.recordLogin();
      await this._authRepository.updateLastLogin(user.id);
      await this._eventBus.publish(AuthEvents.userLoggedIn(user, organizationId));

      return AuthResponseMapper.toLoginResponse({
        token,
        refreshToken: cognitoRefreshToken,
        user,
        organization: organizationData,
        permissions,
        roleKey,
        roleLabel,
        mfaGraceWarning: true,
        daysRemaining: graceInfo.daysRemaining,
        enrollmentToken
      });
    } catch (err) {
      if (err instanceof MfaEnrollmentRequiredError) {
        const tempToken = await this._mfaChallengeAdapter.createPendingEnrollment({
          userId: user.id,
          orgContext,
          cognitoRefreshToken
        });
        return AuthResponseMapper.toMfaEnrollmentRequiredResponse(tempToken);
      }
      throw err;
    }
  }
}
