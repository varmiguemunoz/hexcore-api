export class SettingsController {
  constructor({
    getOrganizationSettingsQuery,
    updateOrganizationSettingsCommand,
    getUsersQuery,
    createUserCommand,
    updateUserCommand,
    deleteUserCommand,
    updateUserStatusCommand,
    resendUserInvitationCommand,
    getUserRolesQuery,
    getUserDepartmentsQuery,
    extractAccessToken
  }) {
    this._getOrgSettings = getOrganizationSettingsQuery;
    this._updateOrgSettings = updateOrganizationSettingsCommand;
    this._getUsers = getUsersQuery;
    this._createUser = createUserCommand;
    this._updateUser = updateUserCommand;
    this._deleteUser = deleteUserCommand;
    this._updateUserStatus = updateUserStatusCommand;
    this._resendInvitation = resendUserInvitationCommand;
    this._getUserRoles = getUserRolesQuery;
    this._getUserDepartments = getUserDepartmentsQuery;
    this._extractAccessToken = extractAccessToken;

    this.getOrganizationSettings = this.getOrganizationSettings.bind(this);
    this.updateOrganizationSettings = this.updateOrganizationSettings.bind(this);
    this.getUsers = this.getUsers.bind(this);
    this.createUser = this.createUser.bind(this);
    this.updateUser = this.updateUser.bind(this);
    this.deleteUser = this.deleteUser.bind(this);
    this.updateUserStatus = this.updateUserStatus.bind(this);
    this.resendUserInvitation = this.resendUserInvitation.bind(this);
    this.getUserRoles = this.getUserRoles.bind(this);
    this.getUserDepartments = this.getUserDepartments.bind(this);
  }

  // ── Organization Settings ────────────────────────────────────────────────

  async getOrganizationSettings(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getOrgSettings.execute({ organizationId });
    return reply.code(200).send({ success: true, message: 'Organization settings retrieved successfully', data });
  }

  async updateOrganizationSettings(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._updateOrgSettings.execute({ ...request.body, organizationId, updatedBy: userId });
    return reply.code(200).send({ success: true, message: 'Organization settings updated successfully', data });
  }

  // ── Users ────────────────────────────────────────────────────────────────

  async getUsers(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getUsers.execute({
      organizationId,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10,
      search: request.query.search,
      role: request.query.role,
      roleKey: request.query.roleKey,
      status: request.query.status,
      sortBy: request.query.sortBy || 'createdAt',
      sortOrder: request.query.sortOrder || 'desc'
    });
    return reply.code(200).send({ success: true, data });
  }

  async createUser(request, reply) {
    const { organizationId, userId } = request.redisData;
    const result = await this._createUser.execute({ ...request.body, organizationId, createdBy: userId });
    return reply.code(201).send({
      success: true,
      message: result.inviteToken ? 'User invited successfully' : 'User created successfully',
      data: result
    });
  }

  async updateUser(request, reply) {
    const { organizationId, userId } = request.redisData;
    const targetUserId = Number(request.params.id);
    const accessToken = this._extractAccessToken(request.redisData.cognitoUser);
    const data = await this._updateUser.execute({
      ...request.body,
      targetUserId,
      organizationId,
      updatedBy: userId,
      accessToken
    });
    return reply.code(200).send({ success: true, message: 'User updated successfully', data });
  }

  async deleteUser(request, reply) {
    const { organizationId, userId } = request.redisData;
    const targetUserId = Number(request.params.id);
    await this._deleteUser.execute({ targetUserId, organizationId, deletedBy: userId });
    return reply.code(200).send({ success: true, message: 'User removed from organization successfully' });
  }

  async updateUserStatus(request, reply) {
    const { organizationId, userId } = request.redisData;
    const targetUserId = Number(request.params.id);
    const data = await this._updateUserStatus.execute({
      targetUserId,
      organizationId,
      status: request.body.status,
      reason: request.body.reason,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'User status updated successfully', data });
  }

  async resendUserInvitation(request, reply) {
    const { organizationId, userId } = request.redisData;
    const targetUserId = Number(request.params.id);
    const data = await this._resendInvitation.execute({ targetUserId, organizationId, sentBy: userId });
    return reply.code(200).send({ success: true, message: 'Invitation resent successfully', data });
  }

  // ── Dropdowns ────────────────────────────────────────────────────────────

  async getUserRoles(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getUserRoles.execute({ organizationId });
    return reply.code(200).send({ success: true, data });
  }

  async getUserDepartments(_request, reply) {
    const data = await this._getUserDepartments.execute();
    return reply.code(200).send({ success: true, data });
  }
}
