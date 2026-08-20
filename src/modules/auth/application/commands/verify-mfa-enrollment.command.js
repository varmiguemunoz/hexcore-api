import { InvalidMfaTempTokenError, MfaInvalidOtpError } from '../../domain/auth.errors.js';
import { AuthEvents } from '../../domain/auth.events.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';

export class VerifyMfaEnrollmentCommand {
  constructor({ authRepository, mfaAdapter, mfaChallengeAdapter, sessionAdapter, eventBus }) {
    this._authRepository = authRepository;
    this._mfaAdapter = mfaAdapter;
    this._mfaChallengeAdapter = mfaChallengeAdapter;
    this._sessionAdapter = sessionAdapter;
    this._eventBus = eventBus;
  }

  async execute({ tempToken, otp }) {
    const pending = await this._mfaChallengeAdapter.getPending(tempToken);
    if (!pending || pending.type !== 'enrollment') throw new InvalidMfaTempTokenError();

    const { userId, orgContext, cognitoRefreshToken } = pending;
    const { organizationId, roleId, roleKey, roleLabel, permissions } = orgContext;

    const encryptedSecret = await this._mfaChallengeAdapter.getTotpSecret(tempToken);
    if (!encryptedSecret) throw new InvalidMfaTempTokenError();

    const secret = this._mfaAdapter.decryptSecret(encryptedSecret);
    const isValid = this._mfaAdapter.verifyOtp(secret, otp);
    if (!isValid) throw new MfaInvalidOtpError();

    await this._authRepository.enrollMfa(userId, { encryptedSecret, method: 'totp' });

    await this._mfaChallengeAdapter.deletePending(tempToken);

    const user = await this._authRepository.findById(userId);

    const { token } = await this._sessionAdapter.createSession({
      userId,
      organizationId,
      roleId,
      roleKey,
      roleLabel,
      permissions,
      extra: {}
    });

    user.recordLogin();
    await this._authRepository.updateLastLogin(userId);
    await this._eventBus.publish(AuthEvents.mfaEnrolled(user, organizationId));

    const organizationData = await this._authRepository.findActiveOrganizationContextById(organizationId);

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
}
