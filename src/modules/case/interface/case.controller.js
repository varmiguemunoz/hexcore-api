export class CaseController {
  constructor({
    getCasesQuery,
    getCaseDetailsQuery,
    createCaseCommand,
    updateCaseCommand,
    archiveCaseCommand,
    restoreCaseCommand,
    addCaseNoteCommand,
    getCaseTypesQuery,
    getIncidentTypesQuery,
    getTreatmentTypesQuery,
    getCaseHierarchyQuery,
    updateCasePatientCommand,
    updateCaseDetailsCommand,
    updateCaseTreatmentCommand,
    updateCaseStatusCommand,
    updateCaseFinancialCommand,
    deleteCaseCommand,
    logCaseFileAccessCommand,
    listLienNegotiationsQuery,
    createLienNegotiationCommand,
    updateLienNegotiationCommand,
    approveLienNegotiationCommand
  }) {
    this._getCases = getCasesQuery;
    this._getCaseDetails = getCaseDetailsQuery;
    this._createCase = createCaseCommand;
    this._updateCase = updateCaseCommand;
    this._archiveCase = archiveCaseCommand;
    this._restoreCase = restoreCaseCommand;
    this._addCaseNote = addCaseNoteCommand;
    this._getCaseTypes = getCaseTypesQuery;
    this._getIncidentTypes = getIncidentTypesQuery;
    this._getTreatmentTypes = getTreatmentTypesQuery;
    this._getCaseHierarchy = getCaseHierarchyQuery;
    this._updateCasePatient = updateCasePatientCommand;
    this._updateCaseDetails = updateCaseDetailsCommand;
    this._updateCaseTreatment = updateCaseTreatmentCommand;
    this._updateCaseStatus = updateCaseStatusCommand;
    this._updateCaseFinancial = updateCaseFinancialCommand;
    this._deleteCase = deleteCaseCommand;
    this._logCaseFileAccess = logCaseFileAccessCommand;
    this._listLienNegotiations = listLienNegotiationsQuery;
    this._createLienNegotiation = createLienNegotiationCommand;
    this._updateLienNegotiation = updateLienNegotiationCommand;
    this._approveLienNegotiation = approveLienNegotiationCommand;

    this.getCases = this.getCases.bind(this);
    this.getCaseDetails = this.getCaseDetails.bind(this);
    this.createCase = this.createCase.bind(this);
    this.updateCase = this.updateCase.bind(this);
    this.archiveCase = this.archiveCase.bind(this);
    this.restoreCase = this.restoreCase.bind(this);
    this.addCaseNote = this.addCaseNote.bind(this);
    this.getCaseTypes = this.getCaseTypes.bind(this);
    this.getIncidentTypes = this.getIncidentTypes.bind(this);
    this.getTreatmentTypes = this.getTreatmentTypes.bind(this);
    this.getCaseHierarchy = this.getCaseHierarchy.bind(this);
    this.updateCasePatient = this.updateCasePatient.bind(this);
    this.updateCaseDetails = this.updateCaseDetails.bind(this);
    this.updateCaseTreatment = this.updateCaseTreatment.bind(this);
    this.updateCaseStatus = this.updateCaseStatus.bind(this);
    this.updateCaseFinancial = this.updateCaseFinancial.bind(this);
    this.deleteCase = this.deleteCase.bind(this);
    this.logCaseFileAccess = this.logCaseFileAccess.bind(this);
    this.listLienNegotiations = this.listLienNegotiations.bind(this);
    this.createLienNegotiation = this.createLienNegotiation.bind(this);
    this.updateLienNegotiation = this.updateLienNegotiation.bind(this);
    this.approveLienNegotiation = this.approveLienNegotiation.bind(this);
  }

  // ── Cases List ──────────────────────────────────────────────────────────────

  async getCases(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getCases.execute({
      organizationId,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10,
      search: request.query.search,
      status: request.query.status,
      priority: request.query.priority,
      paymentStatus: request.query.paymentStatus,
      assignedTo: request.query.assignedTo,
      showArchived: request.query.showArchived === 'true',
      sortBy: request.query.sortBy || 'createdAt',
      sortOrder: request.query.sortOrder || 'desc'
    });
    return reply.code(200).send({ success: true, data });
  }

  // ── Case Details ────────────────────────────────────────────────────────────

  async getCaseDetails(request, reply) {
    const { organizationId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._getCaseDetails.execute({ caseId, organizationId });
    return reply.code(200).send({ success: true, data });
  }

  // ── Create Case ─────────────────────────────────────────────────────────────

  async createCase(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._createCase.execute({
      ...request.body,
      organizationId,
      createdBy: userId
    });
    return reply.code(201).send({ success: true, message: 'Case created successfully', data });
  }

  // ── Update Case ─────────────────────────────────────────────────────────────

  async updateCase(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._updateCase.execute({
      ...request.body,
      caseId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Case updated successfully', data });
  }

  async deleteCase(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._deleteCase.execute({
      caseId,
      organizationId,
      deletedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Case deleted successfully', data });
  }

  async updateCaseDetails(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._updateCaseDetails.execute({
      ...request.body,
      caseId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Case details updated successfully', data });
  }

  async updateCaseTreatment(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._updateCaseTreatment.execute({
      ...request.body,
      caseId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Case treatment updated successfully', data });
  }

  async updateCaseStatus(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._updateCaseStatus.execute({
      ...request.body,
      caseId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Case status updated successfully', data });
  }

  async updateCaseFinancial(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._updateCaseFinancial.execute({
      ...request.body,
      caseId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({
      success: true,
      message: 'Case financial information updated successfully',
      data
    });
  }

  // ── Archive Case ────────────────────────────────────────────────────────────

  async archiveCase(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._archiveCase.execute({
      caseId,
      organizationId,
      reason: request.body.reason,
      notes: request.body.notes,
      archivedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Case archived successfully', data });
  }

  // ── Restore Case ───────────────────────────────────────────────────────────

  async restoreCase(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._restoreCase.execute({
      caseId,
      organizationId,
      reason: request.body?.reason,
      notes: request.body?.notes,
      restoredBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Case restored successfully', data });
  }

  // ── Add Case Note ──────────────────────────────────────────────────────────

  async addCaseNote(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._addCaseNote.execute({
      caseId,
      organizationId,
      title: request.body.title,
      description: request.body.description,
      type: request.body.type || 'note',
      createdBy: userId
    });
    return reply.code(201).send({ success: true, message: 'Note added successfully', data });
  }

  // ── Dropdowns ──────────────────────────────────────────────────────────────

  async getCaseTypes(_request, reply) {
    const data = await this._getCaseTypes.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getIncidentTypes(_request, reply) {
    const data = await this._getIncidentTypes.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getTreatmentTypes(_request, reply) {
    const data = await this._getTreatmentTypes.execute();
    return reply.code(200).send({ success: true, data });
  }

  // ── Case Hierarchy ──────────────────────────────────────────────────────────

  async getCaseHierarchy(request, reply) {
    const { organizationId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._getCaseHierarchy.execute({ caseId, organizationId });
    return reply.code(200).send({ success: true, data });
  }

  async logCaseFileAccess(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const caseFileId = parseInt(request.params.fileId, 10);
    await this._logCaseFileAccess.execute({
      organizationId,
      caseId,
      caseFileId,
      userId,
      action: request.body.action,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent']
    });
    return reply.code(200).send({ success: true });
  }

  async updateCasePatient(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._updateCasePatient.execute({
      ...request.body,
      caseId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Case patient updated successfully', data });
  }

  // ── Lien Negotiations ───────────────────────────────────────────────────────

  async listLienNegotiations(request, reply) {
    const { organizationId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._listLienNegotiations.execute({
      caseId,
      organizationId,
      status: request.query.status,
      page: request.query.page ? parseInt(request.query.page, 10) : undefined,
      limit: request.query.limit ? parseInt(request.query.limit, 10) : undefined
    });
    return reply.code(200).send({ success: true, data });
  }

  async createLienNegotiation(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._createLienNegotiation.execute({
      caseId,
      organizationId,
      createdBy: userId,
      originalAmount: request.body.originalAmount,
      proposedAmount: request.body.proposedAmount,
      notes: request.body.notes
    });
    return reply.code(201).send({ success: true, message: 'Lien negotiation created successfully', data });
  }

  async updateLienNegotiation(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const negotiationId = parseInt(request.params.negotiationId, 10);
    const data = await this._updateLienNegotiation.execute({
      caseId,
      organizationId,
      negotiationId,
      updatedBy: userId,
      originalAmount: request.body.originalAmount,
      proposedAmount: request.body.proposedAmount,
      notes: request.body.notes
    });
    return reply.code(200).send({ success: true, message: 'Lien negotiation updated successfully', data });
  }

  async approveLienNegotiation(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const negotiationId = parseInt(request.params.negotiationId, 10);
    const data = await this._approveLienNegotiation.execute({
      caseId,
      organizationId,
      negotiationId,
      approvedBy: userId,
      finalAmount: request.body.finalAmount
    });
    return reply.code(200).send({ success: true, message: 'Lien negotiation approved successfully', data });
  }
}
