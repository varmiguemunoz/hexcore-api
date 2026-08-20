export class SoapController {
  constructor({
    createSoapNoteCommand,
    updateSoapNoteCommand,
    finalizeSoapNoteCommand,
    amendSoapNoteCommand,
    getSoapNoteCommand,
    listSoapNotesCommand,
    getSoapTemplatesQuery
  }) {
    this._createSoapNote = createSoapNoteCommand;
    this._updateSoapNote = updateSoapNoteCommand;
    this._finalizeSoapNote = finalizeSoapNoteCommand;
    this._amendSoapNote = amendSoapNoteCommand;
    this._getSoapNote = getSoapNoteCommand;
    this._listSoapNotes = listSoapNotesCommand;
    this._getSoapTemplates = getSoapTemplatesQuery;

    this.getSoapTemplates = this.getSoapTemplates.bind(this);
    this.listSoapNotes = this.listSoapNotes.bind(this);
    this.createSoapNote = this.createSoapNote.bind(this);
    this.getSoapNote = this.getSoapNote.bind(this);
    this.updateSoapNote = this.updateSoapNote.bind(this);
    this.finalizeSoapNote = this.finalizeSoapNote.bind(this);
    this.amendSoapNote = this.amendSoapNote.bind(this);
  }

  async getSoapTemplates(_request, reply) {
    const data = await this._getSoapTemplates.execute();
    return reply.code(200).send({ success: true, data });
  }

  async listSoapNotes(request, reply) {
    const { organizationId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._listSoapNotes.execute({
      caseId,
      organizationId,
      patientId: request.query.patientId ? parseInt(request.query.patientId, 10) : undefined,
      fromDate: request.query.fromDate,
      toDate: request.query.toDate,
      status: request.query.status,
      page: request.query.page,
      limit: request.query.limit
    });
    return reply.code(200).send({ success: true, data });
  }

  async createSoapNote(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const data = await this._createSoapNote.execute({
      ...request.body,
      caseId,
      organizationId,
      createdBy: userId
    });
    return reply.code(201).send({ success: true, message: 'SOAP note created successfully', data });
  }

  async getSoapNote(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const noteId = parseInt(request.params.noteId, 10);
    const data = await this._getSoapNote.execute({ noteId, caseId, organizationId, userId });
    return reply.code(200).send({ success: true, data });
  }

  async updateSoapNote(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const noteId = parseInt(request.params.noteId, 10);
    const data = await this._updateSoapNote.execute({
      ...request.body,
      noteId,
      caseId,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'SOAP note updated successfully', data });
  }

  async finalizeSoapNote(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const noteId = parseInt(request.params.noteId, 10);
    const data = await this._finalizeSoapNote.execute({ noteId, caseId, organizationId, userId });
    return reply.code(200).send({ success: true, message: 'SOAP note finalized successfully', data });
  }

  async amendSoapNote(request, reply) {
    const { organizationId, userId } = request.redisData;
    const caseId = parseInt(request.params.id, 10);
    const noteId = parseInt(request.params.noteId, 10);
    const data = await this._amendSoapNote.execute({
      noteId,
      caseId,
      organizationId,
      reason: request.body.reason,
      userId
    });
    return reply.code(200).send({ success: true, message: 'SOAP note opened for amendment', data });
  }
}
