import { UserInactiveError } from '../../domain/auth.errors.js';
import { UserEntity } from '../../domain/user.entity.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';

export class VerifySessionCommand {
  constructor({ authRepository }) {
    this._authRepository = authRepository;
  }

  async execute({ userId, organizationId }) {
    const user = await this._authRepository.findById(userId);
    UserEntity.assertExists(user);
    user.assertCanLogin();

    if (!organizationId) {
      throw new UserInactiveError('Organization context missing');
    }

    const org = await this._authRepository.findActiveOrganizationContextById(organizationId);

    if (!org) {
      throw new UserInactiveError('Invalid organization');
    }

    return AuthResponseMapper.toVerifySessionResponse(user, org);
  }
}
