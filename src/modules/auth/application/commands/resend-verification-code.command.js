import { UserEntity } from '../../domain/user.entity.js';

export class ResendVerificationCodeCommand {
  constructor({ authRepository, identityProvider }) {
    this._authRepository = authRepository;
    this._identityProvider = identityProvider;
  }

  async execute({ email }) {
    const user = await this._authRepository.findByEmail(email);
    UserEntity.assertExists(user);
    UserEntity.assertAlreadyVerified(user);

    try {
      await this._identityProvider.resendVerificationCode(email);
    } catch (err) {
      UserEntity.assertInvalidCredentials(err.message);
    }
  }
}
