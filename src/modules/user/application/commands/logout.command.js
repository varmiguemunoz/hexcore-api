import { UnauthorizedError } from '../../../../shared/errors/app.error.js';

export class LogoutCommand {
  constructor({ sessionAdapter, identityProvider }) {
    this._sessionAdapter = sessionAdapter;
    this._identityProvider = identityProvider;
  }

  async execute({ key, cognitoUser }) {
    if (!key) throw new UnauthorizedError('Invalid session');
    const refreshToken = this._identityProvider.extractRefreshToken(cognitoUser);
    await this._identityProvider.signOutUser(refreshToken);
    await this._sessionAdapter.deleteSession(key);
    return { success: true, message: 'Logout successful' };
  }
}
