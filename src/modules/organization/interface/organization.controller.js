export class OrganizationController {
  constructor({ createOrganizationCommand, updateOrganizationCommand, deleteOrganizationCommand }) {
    this._createCommand = createOrganizationCommand;
    this._updateCommand = updateOrganizationCommand;
    this._deleteCommand = deleteOrganizationCommand;

    this.create = this.create.bind(this);
    this.update = this.update.bind(this);
    this.delete = this.delete.bind(this);
  }

  async create(request, reply) {
    const { name, description } = request.body;
    const { userId, key } = request.redisData;

    const organization = await this._createCommand.execute({
      name,
      description,
      ownerId: userId,
      sessionKey: key
    });

    return reply.code(201).send({
      success: true,
      message: 'Organization created successfully!',
      data: organization
    });
  }

  async update(request, reply) {
    const { name, description } = request.body;
    const { organizationId, userId } = request.redisData;

    const organization = await this._updateCommand.execute({
      organizationId,
      userId,
      name,
      description
    });

    return reply.code(200).send({
      success: true,
      message: 'Organization updated successfully!',
      data: organization
    });
  }

  async delete(request, reply) {
    const { organizationId } = request.params;
    const { userId } = request.redisData;

    await this._deleteCommand.execute({
      organizationId: Number(organizationId),
      userId
    });

    return reply.code(200).send({
      success: true,
      message: 'Organization deleted successfully!'
    });
  }
}
