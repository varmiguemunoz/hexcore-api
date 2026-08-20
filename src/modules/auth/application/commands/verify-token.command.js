import { AuthEvents } from '../../domain/auth.events.js';
import { UserEntity } from '../../domain/user.entity.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';

export class VerifyTokenCommand {
  constructor({ authRepository, identityProvider, eventBus }) {
    this._authRepository = authRepository;
    this._identityProvider = identityProvider;
    this._eventBus = eventBus;
  }

  async execute({ email, otp }) {
    const user = await this._authRepository.findByEmail(email);
    UserEntity.assertExists(user);

    try {
      await this._identityProvider.confirmSignUpUser(email, otp);
    } catch (err) {
      const cognitoProfile = await this._identityProvider.findUserByEmail(email);
      if (cognitoProfile?.status !== 'CONFIRMED') {
        UserEntity.assertInvalidCredentials(err.message);
      }
    }

    await this._identityProvider.adminVerifyEmail(email);
    await this._authRepository.markVerified(user.id);

    await this._eventBus.publish(AuthEvents.userVerified(user));

    return AuthResponseMapper.toUserProfile(user);
  }
}
