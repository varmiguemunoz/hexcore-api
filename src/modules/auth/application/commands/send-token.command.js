import { EmailNotSentError } from '../../domain/auth.errors.js';
import { AuthEvents } from '../../domain/auth.events.js';
import { UserEntity } from '../../domain/user.entity.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';

export class SendTokenCommand {
  constructor({ authRepository, identityProvider, eventBus }) {
    this._authRepository = authRepository;
    this._identityProvider = identityProvider;
    this._eventBus = eventBus;
  }

  async execute({ email }) {
    const user = await this._authRepository.findActiveByEmail(email);
    UserEntity.assertExists(user);

    try {
      await this._identityProvider.resendVerificationCode(email);
    } catch (err) {
      throw new EmailNotSentError(err.message);
    }

    await this._eventBus.publish(AuthEvents.tokenSent(email));

    return AuthResponseMapper.toUserProfile(user);
  }
}
