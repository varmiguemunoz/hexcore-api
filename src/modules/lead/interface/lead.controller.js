export class LeadController {
  constructor({
    getLeadsCmd,
    createNewLeadCmd,
    updateNewLeadCmd,
    updatePatientCmd,
    deleteLeadCmd,
    updateLeadStatusCmd,
    convertLeadToCaseCmd,
    searchExistingContactsCmd,
    getLeadSourcesCmd,
    getReferralSourcesCmd,
    createQuickReferralSourceCmd,
    getLeadHierarchyByIdCmd,
    updateIntakeCmd
  }) {
    this._getLeads = getLeadsCmd;
    this._createNewLead = createNewLeadCmd;
    this._updateNewLead = updateNewLeadCmd;
    this._updatePatient = updatePatientCmd;
    this._deleteLead = deleteLeadCmd;
    this._updateLeadStatus = updateLeadStatusCmd;
    this._convertLeadToCase = convertLeadToCaseCmd;
    this._searchExistingContacts = searchExistingContactsCmd;
    this._getLeadSources = getLeadSourcesCmd;
    this._getReferralSources = getReferralSourcesCmd;
    this._createQuickReferralSource = createQuickReferralSourceCmd;
    this._getLeadHierarchyById = getLeadHierarchyByIdCmd;
    this._updateIntake = updateIntakeCmd;

    for (const m of [
      'getLeads',
      'createLead',
      'updateLead',
      'updatePatient',
      'deleteLead',
      'updateLeadStatus',
      'convertLeadToCase',
      'searchExistingContacts',
      'getLeadSources',
      'getReferralSources',
      'createQuickReferralSource',
      'getLeadHierarchyById',
      'updateIntake'
    ])
      this[m] = this[m].bind(this);
  }

  async getLeads(request, reply) {
    const includeConverted = request.query.includeConverted === 'true';

    const data = await this._getLeads.execute({
      organizationId: request.redisData.organizationId,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10,
      search: request.query.search,
      status: request.query.status,
      assignedTo: request.query.assignedTo,
      leadSource: request.query.leadSource,
      includeConverted
    });
    return reply.code(200).send({ success: true, data });
  }

  async getLeadHierarchyById(request, reply) {
    const data = await this._getLeadHierarchyById.execute({
      leadId: request.params.id,
      organizationId: request.redisData.organizationId
    });
    return reply.code(200).send({ success: true, message: 'Lead retrieved successfully', data });
  }

  async createLead(request, reply) {
    const data = await this._createNewLead.execute({
      ...request.body,
      organizationId: request.redisData.organizationId,
      createdBy: request.redisData.userId
    });
    return reply.code(201).send({ success: true, message: 'Lead created successfully', data });
  }

  async updateLead(request, reply) {
    const data = await this._updateNewLead.execute({
      ...request.body,
      leadId: request.params.id,
      organizationId: request.redisData.organizationId,
      updatedBy: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Lead updated successfully', data });
  }

  async updateIntake(request, reply) {
    const data = await this._updateIntake.execute({
      ...request.body,
      leadId: request.params.id,
      organizationId: request.redisData.organizationId,
      updatedBy: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Lead intake updated successfully', data });
  }

  async updatePatient(request, reply) {
    const data = await this._updatePatient.execute({
      ...request.body,
      leadId: request.params.id,
      organizationId: request.redisData.organizationId,
      updatedBy: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Lead patient updated successfully', data });
  }

  async deleteLead(request, reply) {
    await this._deleteLead.execute({
      leadId: request.params.id,
      organizationId: request.redisData.organizationId,
      deletedBy: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Lead deleted successfully' });
  }

  async updateLeadStatus(request, reply) {
    const data = await this._updateLeadStatus.execute({
      leadId: request.params.id,
      organizationId: request.redisData.organizationId,
      status: request.body.status,
      notes: request.body.notes,
      updatedBy: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Lead status updated successfully', data });
  }

  async convertLeadToCase(request, reply) {
    const data = await this._convertLeadToCase.execute({
      leadId: request.params.id,
      organizationId: request.redisData.organizationId,
      convertedBy: request.redisData.userId,
      ...request.body
    });
    return reply.code(201).send({ success: true, message: 'Lead converted to case successfully', data });
  }

  async searchExistingContacts(request, reply) {
    const data = await this._searchExistingContacts.execute({
      organizationId: request.redisData.organizationId,
      email: request.query.email,
      phone: request.query.phone,
      type: request.query.type
    });
    return reply.code(200).send({ success: true, data });
  }

  async getLeadSources(request, reply) {
    const data = await this._getLeadSources.execute({ organizationId: request.redisData.organizationId });
    return reply.code(200).send({ success: true, data });
  }

  async getReferralSources(request, reply) {
    const data = await this._getReferralSources.execute({
      organizationId: request.redisData.organizationId,
      search: request.query.search,
      type: request.query.type
    });
    return reply.code(200).send({ success: true, data });
  }

  async createQuickReferralSource(request, reply) {
    const data = await this._createQuickReferralSource.execute({
      ...request.body,
      organizationId: request.redisData.organizationId,
      createdBy: request.redisData.userId
    });
    return reply.code(201).send({ success: true, message: 'Referral source created successfully', data });
  }
}
