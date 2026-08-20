import { UserNotFoundError } from '../../domain/user.errors.js';
import { UserEvents } from '../../domain/user.events.js';
import { generateOTP } from '../../../../shared/utils/otp.js';

export class SendMagicLinkCommand {
  constructor({ userRepository, redisClient, emailQueue, buildEmailVerificationTemplate, appEnv, eventBus }) {
    this._userRepository = userRepository;
    this._redisClient = redisClient;
    this._emailQueue = emailQueue;
    this._buildEmailVerificationTemplate = buildEmailVerificationTemplate;
    this._appEnv = appEnv;
    this._eventBus = eventBus;
  }

  async execute({ email }) {
    const user = await this._userRepository.findActiveByEmail(email);
    if (!user) throw new UserNotFoundError();

    const stage = String(this._appEnv || '').toLowerCase();
    const otp = stage === 'local' || stage === 'dev' ? 1234 : generateOTP();

    const key = `OTP_${email}`;
    const otpPayload = JSON.stringify({ otp, userId: user.id, key });
    await this._redisClient.set(key, otpPayload);
    await this._redisClient.expire(key, 300);

    if (stage !== 'local') {
      await this._emailQueue.add(email, 'Please verify your Email', this._buildEmailVerificationTemplate(otp));
    }

    await this._eventBus.publish(UserEvents.magicLinkSent(email));

    return { success: true, message: 'Email sent successfully' };
  }
}
