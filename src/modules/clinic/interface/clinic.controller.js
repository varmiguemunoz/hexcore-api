export class ClinicController {
  constructor({
    getClinicsQuery,
    getClinicByIdQuery,
    createClinicCommand,
    updateClinicCommand,
    deleteClinicCommand,
    updateClinicProviderCommand,
    updateClinicLocationCommand,
    updateClinicPracticeAreasCommand
  }) {
    this._getClinics = getClinicsQuery;
    this._getClinicById = getClinicByIdQuery;
    this._createClinic = createClinicCommand;
    this._updateClinic = updateClinicCommand;
    this._deleteClinic = deleteClinicCommand;
    this._updateClinicProvider = updateClinicProviderCommand;
    this._updateClinicLocation = updateClinicLocationCommand;
    this._updateClinicPracticeAreas = updateClinicPracticeAreasCommand;

    this.getClinics = this.getClinics.bind(this);
    this.getClinicById = this.getClinicById.bind(this);
    this.createClinic = this.createClinic.bind(this);
    this.updateClinic = this.updateClinic.bind(this);
    this.deleteClinic = this.deleteClinic.bind(this);
    this.updateClinicProvider = this.updateClinicProvider.bind(this);
    this.updateClinicLocation = this.updateClinicLocation.bind(this);
    this.updateClinicPracticeAreas = this.updateClinicPracticeAreas.bind(this);
  }

  async getClinics(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getClinics.execute({
      organizationId,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10,
      search: request.query.search,
      sortBy: request.query.sortBy || 'createdAt',
      sortOrder: request.query.sortOrder || 'desc',
      status: request.query.status ?? request.query.active
    });
    return reply.code(200).send({ success: true, data });
  }

  async getClinicById(request, reply) {
    const { organizationId } = request.redisData;
    const clinicId = request.params.id;
    const data = await this._getClinicById.execute({ clinicId, organizationId });
    return reply.code(200).send({ success: true, message: 'Clinic details fetched successfully', data });
  }

  async createClinic(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._createClinic.execute({
      ...request.body,
      organizationId,
      createdBy: userId
    });
    return reply.code(201).send({ success: true, message: 'Clinic created successfully', data });
  }

  async updateClinic(request, reply) {
    const { organizationId, userId } = request.redisData;
    const clinicId = request.params.id;
    const data = await this._updateClinic.execute({
      ...request.body,
      clinicId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Clinic updated successfully', data });
  }

  async deleteClinic(request, reply) {
    const { organizationId, userId } = request.redisData;
    const clinicId = request.params.id;
    await this._deleteClinic.execute({ clinicId, organizationId, deletedBy: userId });
    return reply.code(200).send({ success: true, message: 'Clinic deleted successfully' });
  }

  async updateClinicProvider(request, reply) {
    const { organizationId, userId } = request.redisData;
    const clinicId = request.params.id;
    const data = await this._updateClinicProvider.execute({
      ...request.body,
      clinicId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({
      success: true,
      message: 'Clinic provider updated successfully',
      data
    });
  }

  async updateClinicLocation(request, reply) {
    const { organizationId, userId } = request.redisData;
    const clinicId = request.params.id;
    const data = await this._updateClinicLocation.execute({
      ...request.body,
      clinicId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({
      success: true,
      message: 'Clinic location updated successfully',
      data
    });
  }

  async updateClinicPracticeAreas(request, reply) {
    const { organizationId, userId } = request.redisData;
    const clinicId = request.params.id;
    const data = await this._updateClinicPracticeAreas.execute({
      ...request.body,
      clinicId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({
      success: true,
      message: 'Clinic medical practice areas updated successfully',
      data
    });
  }
}
