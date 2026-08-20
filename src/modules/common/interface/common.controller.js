export class CommonController {
  constructor({
    getStatesQuery,
    getCountriesQuery,
    getActivityTypesQuery,
    globalSearchCommand,
    getSystemInfoQuery,
    validateEmailCommand,
    validatePhoneCommand,
    markNotificationsReadCommand,
    getReferralSourcesQuery,
    getMarketingChannelsQuery,
    getFileCategoriesQuery,
    getLeadStatusesQuery,
    getCaseStatusesQuery,
    getInjuryTypesQuery,
    getPracticeAreasQuery,
    getMedicalPracticeAreasQuery
  }) {
    this._getStates = getStatesQuery;
    this._getCountries = getCountriesQuery;
    this._getActivityTypes = getActivityTypesQuery;
    this._globalSearch = globalSearchCommand;
    this._getSystemInfo = getSystemInfoQuery;
    this._validateEmail = validateEmailCommand;
    this._validatePhone = validatePhoneCommand;
    this._markNotifications = markNotificationsReadCommand;
    this._getReferralSources = getReferralSourcesQuery;
    this._getMarketingChannels = getMarketingChannelsQuery;
    this._getFileCategories = getFileCategoriesQuery;
    this._getLeadStatuses = getLeadStatusesQuery;
    this._getCaseStatuses = getCaseStatusesQuery;
    this._getInjuryTypes = getInjuryTypesQuery;
    this._getPracticeAreas = getPracticeAreasQuery;
    this._getMedicalPracticeAreas = getMedicalPracticeAreasQuery;

    this.getStates = this.getStates.bind(this);
    this.getCountries = this.getCountries.bind(this);
    this.getActivityTypes = this.getActivityTypes.bind(this);
    this.globalSearch = this.globalSearch.bind(this);
    this.getSystemInfo = this.getSystemInfo.bind(this);
    this.validateEmail = this.validateEmail.bind(this);
    this.validatePhone = this.validatePhone.bind(this);
    this.markAllNotificationsRead = this.markAllNotificationsRead.bind(this);
    this.getReferralSources = this.getReferralSources.bind(this);
    this.getMarketingChannels = this.getMarketingChannels.bind(this);
    this.getFileCategories = this.getFileCategories.bind(this);
    this.getLeadStatuses = this.getLeadStatuses.bind(this);
    this.getCaseStatuses = this.getCaseStatuses.bind(this);
    this.getInjuryTypes = this.getInjuryTypes.bind(this);
    this.getPracticeAreas = this.getPracticeAreas.bind(this);
    this.getMedicalPracticeAreas = this.getMedicalPracticeAreas.bind(this);
  }

  async getStates(_request, reply) {
    const data = await this._getStates.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getCountries(_request, reply) {
    const data = await this._getCountries.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getActivityTypes(_request, reply) {
    const data = await this._getActivityTypes.execute();
    return reply.code(200).send({ success: true, data });
  }

  async globalSearch(request, reply) {
    const { organizationId, permissions = [] } = request.redisData;
    const include = request.query.include || 'summary';
    const types = request.query.types
      ? String(request.query.types)
          .split(',')
          .map((entry) => entry.trim())
          .filter(Boolean)
      : undefined;

    const data = await this._globalSearch.execute({
      organizationId,
      permissions,
      include,
      query: request.query.query,
      types,
      limit: Number(request.query.limit) || 20,
      recordType: request.query.recordType,
      recordId: request.query.recordId ? Number(request.query.recordId) : undefined
    });

    return reply.code(200).send({ success: true, data });
  }

  async getSystemInfo(_request, reply) {
    const data = await this._getSystemInfo.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getReferralSources(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getReferralSources.execute({ organizationId });
    return reply.code(200).send({ success: true, data });
  }

  async getMarketingChannels(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getMarketingChannels.execute({ organizationId });
    return reply.code(200).send({ success: true, data });
  }

  async getFileCategories(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getFileCategories.execute({ organizationId });
    return reply.code(200).send({ success: true, data });
  }

  async getLeadStatuses(_request, reply) {
    const data = await this._getLeadStatuses.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getCaseStatuses(_request, reply) {
    const data = await this._getCaseStatuses.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getInjuryTypes(_request, reply) {
    const data = await this._getInjuryTypes.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getPracticeAreas(_request, reply) {
    const data = await this._getPracticeAreas.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getMedicalPracticeAreas(_request, reply) {
    const data = await this._getMedicalPracticeAreas.execute();
    return reply.code(200).send({ success: true, data });
  }

  async validateEmail(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._validateEmail.execute({
      organizationId,
      email: request.body.email,
      excludeUserId: request.body.excludeUserId
    });
    return reply.code(200).send({ success: true, data });
  }

  async validatePhone(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._validatePhone.execute({
      organizationId,
      phone: request.body.phone,
      excludeContactId: request.body.excludeContactId
    });
    return reply.code(200).send({ success: true, data });
  }

  async markAllNotificationsRead(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._markNotifications.execute({ organizationId, userId });
    return reply.code(200).send({
      success: true,
      message: `${data.updatedCount} notifications marked as read`,
      data
    });
  }
}
