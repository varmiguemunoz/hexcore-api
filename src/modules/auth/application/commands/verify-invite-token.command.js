import { InvalidInviteTokenError } from '../../domain/auth.errors.js';
import { UserEntity } from '../../domain/user.entity.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';

export class VerifyInviteTokenCommand {
  constructor({ authRepository, identityProvider, redisClient }) {
    this._authRepository = authRepository;
    this._identityProvider = identityProvider;
    this._redisClient = redisClient;
  }

  async execute({ token, email }) {
    if (!token || !email) throw new InvalidInviteTokenError();

    const redisRaw = await this._redisClient.get(`USER_INVITATION_${token}`);
    if (!redisRaw) throw new InvalidInviteTokenError();

    let data;
    try {
      data = JSON.parse(redisRaw);
    } catch {
      throw new InvalidInviteTokenError();
    }

    if (data.email !== email) throw new InvalidInviteTokenError();

    const [user, cognitoProfile] = await Promise.all([
      this._authRepository.findById(data.userId),
      this._identityProvider.findUserByEmail(email)
    ]);

    UserEntity.assertExists(user);

    // If the Cognito account is missing the invite is broken
    if (!cognitoProfile) throw new InvalidInviteTokenError();

    user.assertCanAcceptInvite();

    return AuthResponseMapper.toInviteTokenResponse(user, data.organizationId);
  }
}
