export class RoleController {
  constructor({
    getAllRolesQuery,
    createRoleCommand,
    getRoleQuery,
    updateRoleCommand,
    assignRoleToUserCommand,
    deleteRoleCommand
  }) {
    this._getAllRoles = getAllRolesQuery;
    this._createRole = createRoleCommand;
    this._getRole = getRoleQuery;
    this._updateRole = updateRoleCommand;
    this._assignRoleToUser = assignRoleToUserCommand;
    this._deleteRole = deleteRoleCommand;

    this.getAll = this.getAll.bind(this);
    this.create = this.create.bind(this);
    this.getOne = this.getOne.bind(this);
    this.update = this.update.bind(this);
    this.assignToUser = this.assignToUser.bind(this);
    this.remove = this.remove.bind(this);
  }

  async getAll(request, reply) {
    const { organizationId } = request.redisData;

    const roles = await this._getAllRoles.execute({ organizationId });

    return reply.code(200).send({
      success: true,
      message: 'Roles retrieved successfully',
      data: roles
    });
  }

  async create(request, reply) {
    // `isPortalAdmin` removed — not in Role schema
    const { name, description, isDefault } = request.body;
    const { organizationId, userId } = request.redisData;

    const role = await this._createRole.execute({
      organizationId,
      userId,
      name,
      description,
      isDefault
    });

    return reply.code(201).send({
      success: true,
      message: 'Role created successfully',
      data: role
    });
  }

  async getOne(request, reply) {
    const roleId = Number(request.params.roleId);
    const { organizationId } = request.redisData;

    const role = await this._getRole.execute({ roleId, organizationId });

    return reply.code(200).send({
      success: true,
      message: 'Role retrieved successfully',
      data: role
    });
  }

  async update(request, reply) {
    const roleId = Number(request.params.roleId);
    // `isPortalAdmin` removed — not in Role schema
    const { name, description, isDefault } = request.body;
    const { organizationId, userId } = request.redisData;

    const role = await this._updateRole.execute({
      roleId,
      organizationId,
      userId,
      name,
      description,
      isDefault
    });

    return reply.code(200).send({
      success: true,
      message: 'Role updated successfully',
      data: role
    });
  }

  async assignToUser(request, reply) {
    const { roleId, userId: targetUserId } = request.body;
    const { organizationId, userId: actingUserId } = request.redisData;

    const result = await this._assignRoleToUser.execute({
      roleId,
      targetUserId,
      organizationId,
      actingUserId
    });

    return reply.code(200).send({
      success: true,
      message: `Role ${result.action === 'no-op' ? 'already assigned' : result.action} successfully`,
      data: result
    });
  }

  async remove(request, reply) {
    const roleId = Number(request.params.roleId);
    const { organizationId } = request.redisData;

    await this._deleteRole.execute({ roleId, organizationId });

    return reply.code(200).send({
      success: true,
      message: 'Role deleted successfully'
    });
  }
}
