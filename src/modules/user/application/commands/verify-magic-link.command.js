import { validateOtp } from '../../../../shared/utils/otp.js';
import { UserEvents } from '../../domain/user.events.js';
import { UserNotFoundError } from '../../domain/user.errors.js';

export class VerifyMagicLinkCommand {
  constructor({ userRepository, sessionAdapter, redisClient, eventBus }) {
    this._userRepository = userRepository;
    this._sessionAdapter = sessionAdapter;
    this._redisClient = redisClient;
    this._eventBus = eventBus;
  }

  async execute({ email, otp, organizationId = null }) {
    const stored = await validateOtp({ key: `OTP_${email}`, otp });

    await this._userRepository.markVerified(stored.userId);

    const orgContext = organizationId
      ? await this._userRepository.findOrgContext(stored.userId, organizationId)
      : await this._userRepository.findPrimaryOrgContext(stored.userId);

    const { token } = await this._sessionAdapter.createSession({
      userId: stored.userId,
      organizationId: orgContext.organizationId,
      roleId: orgContext.roleId,
      roleKey: orgContext.roleKey,
      roleLabel: orgContext.roleLabel,
      permissions: orgContext.permissions
    });

    await this._userRepository.updateLastLogin(stored.userId);

    const user = await this._userRepository.findById(stored.userId);
    if (!user) throw new UserNotFoundError();
    await this._eventBus.publish(UserEvents.userVerified(user));

    return { success: true, message: 'OTP verified successfully', authToken: token };
  }
}
