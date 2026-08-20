import { SessionExpiredError } from '../../domain/auth.errors.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';

export class RefreshSessionCommand {
  constructor({ sessionAdapter, authRepository, identityProvider }) {
    this._sessionAdapter = sessionAdapter;
    this._authRepository = authRepository;
    this._identityProvider = identityProvider;
  }

  async execute({ refreshToken, userId, organizationId }) {
    let cognitoResult;
    try {
      cognitoResult = await this._identityProvider.refreshCognitoToken(refreshToken);
    } catch {
      throw new SessionExpiredError('Failed to refresh session. Please login again.');
    }

    const { roleId, roleKey, roleLabel, organizationData, permissions } =
      await this._authRepository.findPrimaryOrgContext(userId);

    const authResult = { ...cognitoResult, RefreshToken: cognitoResult.RefreshToken ?? refreshToken };

    await this._sessionAdapter.deleteSessionsByUserId(userId);

    const { token } = await this._sessionAdapter.createSession({
      userId,
      organizationId,
      roleId,
      roleKey,
      roleLabel,
      permissions,
      extra: { cognitoUser: authResult }
    });

    return AuthResponseMapper.toRefreshSessionResponse({
      token,
      refreshToken: authResult.RefreshToken || refreshToken,
      organization: organizationData,
      permissions,
      roleKey,
      roleLabel
    });
  }
}
