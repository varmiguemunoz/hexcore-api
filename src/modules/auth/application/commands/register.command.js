import { AuthEvents } from '../../domain/auth.events.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';
import { UserEntity } from '../../domain/user.entity.js';

export class RegisterCommand {
  constructor({ authRepository, identityProvider, eventBus, unitOfWork }) {
    this._authRepository = authRepository;
    this._identityProvider = identityProvider;
    this._events = eventBus;
    this._unitOfWork = unitOfWork;
  }

  async execute({ email, firstName, lastName, password, phone, role, department }) {
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await this._authRepository.findByEmail(normalizedEmail);
    UserEntity.assertDuplicate(existingUser);

    const fullName = `${firstName} ${lastName}`.trim();

    const { cognitoUserId } = await this._identityProvider.signUpUser(
      normalizedEmail,
      fullName,
      firstName,
      lastName,
      phone,
      role,
      department,
      password
    );

    let user;

    try {
      user = await this._unitOfWork.run(async (transaction) =>
        this._authRepository.create(
          {
            cognitoUserId,
            firstName,
            lastName,
            email: normalizedEmail,
            phone
          },
          { transaction }
        )
      );
    } catch (dbError) {
      await this._identityProvider.deleteUnverifiedUserByEmail(normalizedEmail);
      throw dbError;
    }

    await this._events.publish(AuthEvents.userRegistered(user));

    return AuthResponseMapper.toUserProfile(user);
  }
}
