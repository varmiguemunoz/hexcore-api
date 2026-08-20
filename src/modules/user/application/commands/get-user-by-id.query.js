import { UserNotFoundError } from '../../domain/user.errors.js';

export class GetUserByIdQuery {
  constructor({ userRepository }) {
    this._userRepository = userRepository;
  }

  async execute({ userId }) {
    const user = await this._userRepository.findById(userId);
    if (!user) throw new UserNotFoundError();

    return user.toPublicProfile();
  }
}
