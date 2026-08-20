import { InvalidInviteTokenError } from '../../domain/auth.errors.js';
import { AuthEvents } from '../../domain/auth.events.js';
import { UserEntity } from '../../domain/user.entity.js';

export class AcceptInviteCommand {
  constructor({ authRepository, identityProvider, redisClient, eventBus, unitOfWork }) {
    this._authRepository = authRepository;
    this._identityProvider = identityProvider;
    this._redisClient = redisClient;
    this._eventBus = eventBus;
    this._unitOfWork = unitOfWork;
  }

  async execute({ token, email, password, confirmPassword }) {
    if (!token || !email || !password || !confirmPassword) {
      throw new InvalidInviteTokenError();
    }

    if (password !== confirmPassword) {
      UserEntity.assertInvalidCredentials('Passwords do not match');
    }

    if (password.length < 8) {
      UserEntity.assertInvalidCredentials('Password must be at least 8 characters long');
    }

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
    user.assertCanAcceptInvite();

    // Cognito account must exist — if it's gone the invite is broken and must be resent.
    if (!cognitoProfile) throw new InvalidInviteTokenError();

    if (cognitoProfile.status !== 'CONFIRMED') {
      await this._identityProvider.adminConfirmSignUp(email);
    }

    // Set the user's chosen password permanently.
    await this._identityProvider.changePasswordAsAnAdmin(email, password);

    await this._unitOfWork.run(async (transaction) => {
      await this._authRepository.updateUser({ id: user.id }, { status: 'active' }, { transaction });

      await this._authRepository.updateOrgUser(
        { userId: user.id, organizationId: data.organizationId },
        { inviteStatus: 'accepted' },
        { transaction }
      );
    });

    await this._redisClient.del(`USER_INVITATION_${token}`);

    await this._eventBus.publish(AuthEvents.inviteAccepted(user, data.organizationId));
  }
}
