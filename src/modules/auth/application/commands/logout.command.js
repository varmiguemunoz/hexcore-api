import { UnauthorizedError } from '../../../../shared/errors/app.error.js';
import { AuthEvents } from '../../domain/auth.events.js';

export class LogoutCommand {
  constructor({ sessionAdapter, identityProvider, eventBus }) {
    this._sessionAdapter = sessionAdapter;
    this._identityProvider = identityProvider;
    this._eventBus = eventBus;
  }

  async execute({ key, userId, cognitoUser }) {
    if (!key) throw new UnauthorizedError('Invalid session');

    const refreshToken = this._identityProvider.extractRefreshToken(cognitoUser);
    await this._identityProvider.signOutUser(refreshToken);
    await this._sessionAdapter.deleteSession(key);
    await this._eventBus.publish(AuthEvents.userLoggedOut(userId, key));
  }
}
