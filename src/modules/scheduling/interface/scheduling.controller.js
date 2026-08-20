export class SchedulingController {
  constructor({
    createAppointmentCmd,
    getAppointmentsCmd,
    getAppointmentByIdCmd,
    updateAppointmentCmd,
    updateAppointmentStatusCmd,
    rescheduleAppointmentCmd,
    deleteAppointmentCmd,
    getCalendarCmd,
    checkConflictCmd,
    createClinicLocationCmd,
    updateClinicLocationCmd,
    deleteClinicLocationCmd,
    getClinicLocationsCmd,
    getProvidersCmd,
    createProviderCmd,
    updateProviderCmd,
    deleteProviderCmd,
    getAppointmentTypesCmd,
    createAppointmentTypeCmd,
    updateAppointmentTypeCmd,
    deleteAppointmentTypeCmd,
    getProviderByIdCmd
  }) {
    this._create = createAppointmentCmd;
    this._getAll = getAppointmentsCmd;
    this._getById = getAppointmentByIdCmd;
    this._update = updateAppointmentCmd;
    this._updateStatus = updateAppointmentStatusCmd;
    this._reschedule = rescheduleAppointmentCmd;
    this._delete = deleteAppointmentCmd;
    this._getCalendar = getCalendarCmd;
    this._checkConflict = checkConflictCmd;
    this._createClinicLocation = createClinicLocationCmd;
    this._updateClinicLocation = updateClinicLocationCmd;
    this._deleteClinicLocation = deleteClinicLocationCmd;
    this._getClinicLocations = getClinicLocationsCmd;
    this._getProviders = getProvidersCmd;
    this._createProvider = createProviderCmd;
    this._updateProvider = updateProviderCmd;
    this._deleteProvider = deleteProviderCmd;
    this._getAppointmentTypes = getAppointmentTypesCmd;
    this._createAppointmentType = createAppointmentTypeCmd;
    this._updateAppointmentType = updateAppointmentTypeCmd;
    this._deleteAppointmentType = deleteAppointmentTypeCmd;
    this._getProviderById = getProviderByIdCmd;

    for (const m of [
      'createAppointment',
      'getAppointments',
      'getAppointmentById',
      'updateAppointment',
      'updateAppointmentStatus',
      'rescheduleAppointment',
      'deleteAppointment',
      'getCalendar',
      'checkConflict',
      'createClinicLocation',
      'updateClinicLocation',
      'deleteClinicLocation',
      'getClinicLocations',
      'getProviders',
      'createProvider',
      'updateProvider',
      'deleteProvider',
      'getAppointmentTypes',
      'createAppointmentType',
      'updateAppointmentType',
      'deleteAppointmentType',
      'getProviderById'
    ])
      this[m] = this[m].bind(this);
  }

  async createAppointment(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._create.execute({
      ...request.body,
      organizationId,
      createdBy: userId
    });
    return reply.code(201).send({ success: true, message: 'Appointment created successfully', data });
  }

  async getAppointments(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getAll.execute({
      organizationId,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10,
      date: request.query.date,
      providerId: request.query.providerId,
      status: request.query.status,
      search: request.query.search
    });
    return reply.code(200).send({ success: true, data });
  }

  async getAppointmentById(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getById.execute({
      appointmentId: request.params.id,
      organizationId
    });
    return reply.code(200).send({ success: true, data });
  }

  async updateAppointment(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._update.execute({
      ...request.body,
      appointmentId: request.params.id,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Appointment updated successfully', data });
  }

  async updateAppointmentStatus(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._updateStatus.execute({
      appointmentId: request.params.id,
      organizationId,
      status: request.body.status,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Appointment status updated', data });
  }

  async rescheduleAppointment(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._reschedule.execute({
      ...request.body,
      appointmentId: request.params.id,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Appointment rescheduled successfully', data });
  }

  async deleteAppointment(request, reply) {
    const { organizationId, userId } = request.redisData;
    await this._delete.execute({
      appointmentId: request.params.id,
      organizationId,
      deletedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Appointment cancelled successfully' });
  }

  async getCalendar(request, reply) {
    const { organizationId } = request.redisData;
    const providerIds = request.query.providerIds ? String(request.query.providerIds).split(',').map(Number) : [];
    const data = await this._getCalendar.execute({
      organizationId,
      startDate: request.query.startDate,
      endDate: request.query.endDate,
      providerIds,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 200
    });
    return reply.code(200).send({ success: true, data });
  }

  async getProviders(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getProviders.execute({
      organizationId,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10
    });
    return reply.code(200).send({ success: true, data });
  }

  async getProviderById(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getProviderById.execute({
      providerId: request.params.id,
      organizationId
    });
    return reply.code(200).send({ success: true, data });
  }

  async createProvider(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._createProvider.execute({ ...request.body, organizationId, createdBy: userId });
    return reply.code(201).send({ success: true, message: 'Provider created successfully', data });
  }

  async updateProvider(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._updateProvider.execute({
      providerId: request.params.id,
      organizationId,
      updatedBy: userId,
      ...request.body
    });
    return reply.code(200).send({ success: true, message: 'Provider updated successfully', data });
  }

  async deleteProvider(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._deleteProvider.execute({
      providerId: request.params.id,
      organizationId,
      deletedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Provider deleted successfully', data });
  }

  async checkConflict(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._checkConflict.execute({ ...request.body, organizationId });
    return reply.code(200).send({ success: true, data });
  }

  async getClinicLocations(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getClinicLocations.execute({
      organizationId,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10,
      status: request.query.status,
      search: request.query.search
    });
    return reply.code(200).send({ success: true, data });
  }

  async createClinicLocation(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._createClinicLocation.execute({ ...request.body, organizationId, createdBy: userId });
    return reply.code(201).send({ success: true, message: 'Clinic location created successfully', data });
  }

  async updateClinicLocation(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._updateClinicLocation.execute({
      clinicLocationId: request.params.id,
      organizationId,
      updatedBy: userId,
      ...request.body
    });
    return reply.code(200).send({ success: true, message: 'Clinic location updated successfully', data });
  }

  async deleteClinicLocation(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._deleteClinicLocation.execute({
      clinicLocationId: request.params.id,
      organizationId,
      deletedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Clinic location deleted successfully', data });
  }

  async getAppointmentTypes(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getAppointmentTypes.execute({
      organizationId,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10
    });
    return reply.code(200).send({ success: true, data });
  }

  async createAppointmentType(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._createAppointmentType.execute({ ...request.body, organizationId, createdBy: userId });
    return reply.code(201).send({ success: true, message: 'Appointment type created successfully', data });
  }

  async updateAppointmentType(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._updateAppointmentType.execute({
      appointmentTypeId: request.params.id,
      organizationId,
      updatedBy: userId,
      ...request.body
    });
    return reply.code(200).send({ success: true, message: 'Appointment type updated successfully', data });
  }

  async deleteAppointmentType(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._deleteAppointmentType.execute({
      appointmentTypeId: request.params.id,
      organizationId,
      deletedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Appointment type deleted successfully', data });
  }
}
