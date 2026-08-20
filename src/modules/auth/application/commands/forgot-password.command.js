import crypto from 'crypto';
import { AuthEvents } from '../../domain/auth.events.js';
import { UserEntity } from '../../domain/user.entity.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';
import { UserNotFoundError, UserNotVerifiedError } from '../../domain/auth.errors.js';
import { RBAC_ROLE_OWNER } from '../../../../shared/constants/rbac.roles.js';

export class ForgotPasswordCommand {
  constructor({ authRepository, identityProvider, unitOfWork, eventBus }) {
    this._authRepository = authRepository;
    this._identityProvider = identityProvider;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ email }) {
    const normalizedEmail = email.toLowerCase().trim();

    // 1. Resolve both sources in parallel.
    const [dbUser, cognitoProfile] = await Promise.all([
      this._authRepository
        .findActiveByEmail(normalizedEmail)
        .then((u) => u ?? this._authRepository.findByEmail(normalizedEmail)),
      this._identityProvider.findUserByEmail(normalizedEmail)
    ]);

    // 2. Neither exists → nothing to reset.
    if (!dbUser && !cognitoProfile) throw new UserNotFoundError();

    let user = dbUser;

    // 3. Cognito only — auto-provision the DB record.
    if (!dbUser && cognitoProfile) {
      if (cognitoProfile.status !== 'CONFIRMED' || !cognitoProfile.emailVerified) {
        throw new UserNotVerifiedError();
      }

      const cognitoUserId = cognitoProfile.cognitoUserId ?? cognitoProfile.sub ?? null;
      const firstName = (cognitoProfile.firstName || '').trim();
      const lastName = (cognitoProfile.lastName || '').trim();

      user = await this._unitOfWork.run(async (transaction) => {
        const createdUser = await this._authRepository.create(
          { cognitoUserId, firstName, lastName, email: normalizedEmail },
          { transaction }
        );
        await this._authRepository.markVerified(createdUser.id, { transaction });
        createdUser.verify();
        return createdUser;
      });
    }

    // 4. DB only — create the Cognito record and sync the sub back.
    if (dbUser && !cognitoProfile) {
      const orgContext = await this._authRepository.findPrimaryOrgContext(dbUser.id);
      const companyName = orgContext?.organizationData?.companyName ?? '';
      const roleKey = orgContext?.roleKey ?? RBAC_ROLE_OWNER;
      const fullName = `${dbUser.firstName} ${dbUser.lastName}`.trim();

      const { cognitoUserId } = await this._identityProvider.signUpUser(
        normalizedEmail,
        fullName,
        dbUser.firstName,
        dbUser.lastName,
        roleKey,
        'Administration',
        _generateTempPassword(),
        companyName
      );

      await this._identityProvider.adminConfirmSignUp(normalizedEmail);
      await this._authRepository.updateUser({ id: dbUser.id }, { cognitoUserId });
    }

    // 5. Send the reset email via Cognito.
    try {
      await this._identityProvider.forgotPassword(normalizedEmail);
    } catch (err) {
      UserEntity.assertInvalidCredentials(err.message);
    }

    await this._eventBus.publish(AuthEvents.passwordResetSent(user));
    return AuthResponseMapper.toUserProfile(user);
  }
}

/* 
 Mirrors the same policy used in cognito.adapter.js:
 one character from each required character class is included, 
 the remaining characters are filled randomly, and the final password is shuffled before use.
 This password is only used during Cognito account creation, is discarded immediately afterward,
 and is later replaced through the forgotPassword flow.
 */

function _generateTempPassword() {
  const sets = ['abcdefghijklmnopqrstuvwxyz', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '0123456789', '!@#$%^&*'];
  const chars = sets.map((s) => s[crypto.randomInt(0, s.length)]);
  const all = sets.join('');
  while (chars.length < 16) chars.push(all[crypto.randomInt(0, all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
