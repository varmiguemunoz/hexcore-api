import { UserEntity } from '../../domain/user.entity.js';

export class ResendForgotPasswordCodeCommand {
  constructor({ authRepository, identityProvider }) {
    this._authRepository = authRepository;
    this._identityProvider = identityProvider;
  }

  async execute({ email }) {
    const user = await this._authRepository.findByEmail(email);
    UserEntity.assertExists(user);
    UserEntity.assertNotVerified(user);

    try {
      await this._identityProvider.forgotPassword(email);
    } catch (err) {
      UserEntity.assertInvalidCredentials(err.message);
    }
  }
}
