import { AuthEvents } from '../../domain/auth.events.js';
import { UserEntity } from '../../domain/user.entity.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';

export class ResetPasswordCommand {
  constructor({ authRepository, identityProvider, eventBus }) {
    this._authRepository = authRepository;
    this._identityProvider = identityProvider;
    this._eventBus = eventBus;
  }

  async execute({ email, newPassword, confirmPassword, verificationCode }) {
    if (newPassword !== confirmPassword) {
      UserEntity.assertInvalidCredentials('Passwords do not match');
    }

    if (!newPassword || newPassword.length < 8) {
      UserEntity.assertInvalidCredentials('Password must be at least 8 characters long');
    }

    const user = await this._authRepository.findActiveByEmail(email);
    UserEntity.assertExists(user);

    try {
      await this._identityProvider.verifyConfirmationCodeAndResetPassword(email, verificationCode, newPassword);
    } catch (err) {
      UserEntity.assertInvalidCredentials(err.message);
    }

    await this._authRepository.updateUser({ id: user.id }, { status: 'active' });

    await this._eventBus.publish(AuthEvents.passwordReset(user.id));

    return AuthResponseMapper.toUserProfile(user);
  }
}
