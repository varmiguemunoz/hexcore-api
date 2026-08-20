export class PermissionController {
  constructor({
    getAllPermissionsQuery,
    getRolePermissionsQuery,
    assignPermissionsToRoleCommand,
    revokePermissionsFromRoleCommand,
    checkRoleResourceAccessCommand
  }) {
    this._getAllPermissions = getAllPermissionsQuery;
    this._getRolePermissions = getRolePermissionsQuery;
    this._assignPermissionsToRole = assignPermissionsToRoleCommand;
    this._revokePermissionsFromRole = revokePermissionsFromRoleCommand;
    this._checkRoleResourceAccess = checkRoleResourceAccessCommand;

    this.getAll = this.getAll.bind(this);
    this.getByRole = this.getByRole.bind(this);
    this.assign = this.assign.bind(this);
    this.revoke = this.revoke.bind(this);
    this.checkAccess = this.checkAccess.bind(this);
  }

  async getAll(_request, reply) {
    const permissions = await this._getAllPermissions.execute();

    return reply.code(200).send({
      success: true,
      message: 'Permissions retrieved successfully',
      data: permissions
    });
  }

  async getByRole(request, reply) {
    const roleId = Number(request.params.roleId);
    const { organizationId } = request.redisData;

    const permissions = await this._getRolePermissions.execute({
      roleId,
      organizationId
    });

    return reply.code(200).send({
      success: true,
      message: 'Role permissions retrieved successfully',
      data: permissions
    });
  }

  async assign(request, reply) {
    const { roleId, permissionIds } = request.body;
    const { organizationId, userId } = request.redisData;

    const result = await this._assignPermissionsToRole.execute({
      roleId,
      permissionIds,
      organizationId,
      userId
    });

    return reply.code(200).send({
      success: true,
      message: 'Permissions updated successfully',
      data: result
    });
  }

  async revoke(request, reply) {
    const { roleId, permissionIds } = request.body;
    const { organizationId } = request.redisData;

    const result = await this._revokePermissionsFromRole.execute({
      roleId,
      permissionIds,
      organizationId
    });

    return reply.code(200).send({
      success: true,
      message: 'Permissions revoked successfully',
      data: result
    });
  }

  async checkAccess(request, reply) {
    const roleId = Number(request.query.roleId);
    const userId = request.query.userId ? Number(request.query.userId) : null;
    const resource = request.query.resource;
    const { organizationId } = request.redisData;

    const result = await this._checkRoleResourceAccess.execute({
      roleId,
      userId,
      resource,
      organizationId
    });

    return reply.code(200).send({
      success: true,
      message: result.hasAccess
        ? `Role has access to ${result.actionCount} action(s) for resource '${resource}'`
        : `Role has no access to resource '${resource}'`,
      data: result
    });
  }
}
