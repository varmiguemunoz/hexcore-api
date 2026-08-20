import { InvalidMfaTempTokenError, MfaInvalidOtpError } from '../../domain/auth.errors.js';
import { AuthEvents } from '../../domain/auth.events.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';

export class VerifyMfaChallengeCommand {
  constructor({ authRepository, mfaAdapter, mfaChallengeAdapter, sessionAdapter, eventBus }) {
    this._authRepository = authRepository;
    this._mfaAdapter = mfaAdapter;
    this._mfaChallengeAdapter = mfaChallengeAdapter;
    this._sessionAdapter = sessionAdapter;
    this._eventBus = eventBus;
  }

  async execute({ tempToken, otp, rememberMe = false, deviceId }) {
    const pending = await this._mfaChallengeAdapter.getPending(tempToken);
    if (!pending || pending.type !== 'challenge') throw new InvalidMfaTempTokenError();

    const { userId, orgContext, cognitoRefreshToken } = pending;
    const { organizationId, roleId, roleKey, roleLabel, permissions } = orgContext;

    const mfaRecord = await this._authRepository.findMfaSecret(userId);
    if (!mfaRecord?.mfaSecret) throw new InvalidMfaTempTokenError();

    const secret = this._mfaAdapter.decryptSecret(mfaRecord.mfaSecret);
    const isValid = this._mfaAdapter.verifyOtp(secret, otp);
    if (!isValid) throw new MfaInvalidOtpError();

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

    if (rememberMe && deviceId) {
      await this._mfaChallengeAdapter.storeTrustedDevice(userId, deviceId);
    }

    user.recordLogin();
    await this._authRepository.updateLastLogin(userId);
    await this._eventBus.publish(AuthEvents.mfaChallengeVerified(user, organizationId));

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
