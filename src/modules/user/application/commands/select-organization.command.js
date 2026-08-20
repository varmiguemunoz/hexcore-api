import { UnauthorizedError } from '../../../../shared/errors/app.error.js';

export class SelectOrganizationCommand {
  constructor({ userRepository, redisClient }) {
    this._userRepository = userRepository;
    this._redisClient = redisClient;
  }

  async execute({ userId, organizationId, key }) {
    if (!key) throw new UnauthorizedError('Login required');

    const sessionRaw = await this._redisClient.get(key);
    if (!sessionRaw) throw new UnauthorizedError('Login required');

    const session = JSON.parse(sessionRaw);

    // Validate membership
    const {
      organizationId: orgId,
      roleId,
      roleKey,
      roleLabel,
      permissions
    } = await this._userRepository.findOrgContext(userId, organizationId);

    if (!orgId) throw new UnauthorizedError("You don't have access to this organization");

    const updatedSession = {
      ...session,
      organizationId: orgId,
      roleId,
      roleKey,
      roleLabel,
      permissions
    };

    await this._redisClient.set(key, JSON.stringify(updatedSession));
    await this._redisClient.expire(key, 86400);

    return { success: true, message: 'Organization selected successfully' };
  }
}
