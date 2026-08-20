export class CommunicationsController {
  constructor({
    getConversationsCmd,
    getConversationByIdCmd,
    startConversationCmd,
    sendMessageCmd,
    markConversationReadCmd,
    updateConversationStatusCmd,
    getContactsCmd,
    getContactByIdCmd,
    createContactCmd,
    updateContactDndCmd,
    searchCommunicationsCmd,
    addConversationNoteCmd,
    getConversationNotesCmd,
    updateConversationNoteCmd,
    deleteConversationNoteCmd,
    makeCallToContactCmd,
    makeCallToLeadCmd,
    uploadCommAttachmentCmd,
    updateConversationTagsCmd,
    getAvailablePhoneNumbersCmd,
    registerA2pCmd,
    getA2pRegistrationCmd,
    resubmitA2pCampaignCmd,
    registerMockA2pCmd
  }) {
    this._getConversations = getConversationsCmd;
    this._getConversationById = getConversationByIdCmd;
    this._startConversation = startConversationCmd;
    this._sendMessage = sendMessageCmd;
    this._markConversationRead = markConversationReadCmd;
    this._updateConversationStatus = updateConversationStatusCmd;
    this._getContacts = getContactsCmd;
    this._getContactById = getContactByIdCmd;
    this._createContact = createContactCmd;
    this._updateContactDnd = updateContactDndCmd;
    this._searchCommunications = searchCommunicationsCmd;
    this._addConversationNote = addConversationNoteCmd;
    this._getConversationNotes = getConversationNotesCmd;
    this._updateConversationNote = updateConversationNoteCmd;
    this._deleteConversationNote = deleteConversationNoteCmd;
    this._makeCallToContact = makeCallToContactCmd;
    this._makeCallToLead = makeCallToLeadCmd;
    this._uploadCommAttachment = uploadCommAttachmentCmd;
    this._updateConversationTags = updateConversationTagsCmd;
    this._getAvailablePhoneNumbers = getAvailablePhoneNumbersCmd;
    this._registerA2p = registerA2pCmd;
    this._getA2pRegistration = getA2pRegistrationCmd;
    this._resubmitA2pCampaign = resubmitA2pCampaignCmd;
    this._registerMockA2p = registerMockA2pCmd;

    for (const m of [
      'getConversations',
      'getConversationById',
      'startConversation',
      'sendMessage',
      'markConversationRead',
      'updateConversationStatus',
      'getContacts',
      'getContactById',
      'createContact',
      'updateContactDnd',
      'searchCommunications',
      'addConversationNote',
      'getConversationNotes',
      'updateConversationNote',
      'deleteConversationNote',
      'makeCallToContact',
      'makeCallToLead',
      'uploadAttachments',
      'updateConversationTags',
      'getAvailablePhoneNumbers',
      'registerA2p',
      'getA2pRegistration',
      'resubmitA2pCampaign',
      'registerMockA2p'
    ]) {
      this[m] = this[m].bind(this);
    }
  }

  async startConversation(request, reply) {
    const result = await this._startConversation.execute({
      organizationId: request.redisData.organizationId,
      contactId: parseInt(request.body.contactId)
    });
    return reply.status(201).send(result);
  }

  async getConversations(request, reply) {
    const rawTags = request.query.tags;
    const tags = rawTags
      ? (Array.isArray(rawTags) ? rawTags : rawTags.split(',').map((t) => t.trim())).filter(Boolean)
      : undefined;

    const result = await this._getConversations.execute({
      organizationId: request.redisData.organizationId,
      status: request.query.status,
      assignedToId: request.query.assignedToId ? parseInt(request.query.assignedToId) : undefined,
      unreadOnly: request.query.unreadOnly === 'true',
      tags,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 20
    });
    return reply.send(result);
  }

  async getConversationById(request, reply) {
    const result = await this._getConversationById.execute({
      organizationId: request.redisData.organizationId,
      conversationId: parseInt(request.params.id),
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10
    });
    return reply.send(result);
  }

  async sendMessage(request, reply) {
    const result = await this._sendMessage.execute({
      organizationId: request.redisData.organizationId,
      conversationId: parseInt(request.params.id),
      body: request.body.body,
      channel: request.body.channel,
      attachments: request.body.attachments ?? [],
      sentByUserId: request.redisData.userId
    });
    return reply.status(201).send(result);
  }

  async markConversationRead(request, reply) {
    const result = await this._markConversationRead.execute({
      organizationId: request.redisData.organizationId,
      conversationId: parseInt(request.params.id)
    });
    return reply.send(result);
  }

  async updateConversationStatus(request, reply) {
    const result = await this._updateConversationStatus.execute({
      organizationId: request.redisData.organizationId,
      conversationId: parseInt(request.params.id),
      status: request.body.status
    });
    return reply.send(result);
  }

  async getContacts(request, reply) {
    const result = await this._getContacts.execute({
      organizationId: request.redisData.organizationId,
      search: request.query.search,
      type: request.query.type,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 20
    });
    return reply.send(result);
  }

  async getContactById(request, reply) {
    const result = await this._getContactById.execute({
      organizationId: request.redisData.organizationId,
      contactId: parseInt(request.params.id)
    });
    return reply.send(result);
  }

  async createContact(request, reply) {
    const result = await this._createContact.execute({
      organizationId: request.redisData.organizationId,
      ...request.body,
      createdBy: request.redisData.userId
    });
    return reply.status(201).send(result);
  }

  async updateContactDnd(request, reply) {
    const result = await this._updateContactDnd.execute({
      organizationId: request.redisData.organizationId,
      contactId: parseInt(request.params.id),
      ...request.body
    });
    return reply.send(result);
  }

  async searchCommunications(request, reply) {
    const result = await this._searchCommunications.execute({
      organizationId: request.redisData.organizationId,
      query: request.query.q,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 20
    });
    return reply.send(result);
  }

  async addConversationNote(request, reply) {
    const result = await this._addConversationNote.execute({
      organizationId: request.redisData.organizationId,
      conversationId: parseInt(request.params.id),
      body: request.body.body,
      sentByUserId: request.redisData.userId
    });
    return reply.status(201).send(result);
  }

  async getConversationNotes(request, reply) {
    const result = await this._getConversationNotes.execute({
      organizationId: request.redisData.organizationId,
      conversationId: parseInt(request.params.id),
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 50
    });
    return reply.send(result);
  }

  async updateConversationNote(request, reply) {
    const result = await this._updateConversationNote.execute({
      organizationId: request.redisData.organizationId,
      conversationId: parseInt(request.params.id),
      noteId: parseInt(request.params.noteId),
      body: request.body.body
    });
    return reply.send(result);
  }

  async deleteConversationNote(request, reply) {
    await this._deleteConversationNote.execute({
      organizationId: request.redisData.organizationId,
      conversationId: parseInt(request.params.id),
      noteId: parseInt(request.params.noteId)
    });
    return reply.code(200).send({ success: true, message: 'Note deleted successfully' });
  }

  async makeCallToContact(request, reply) {
    const result = await this._makeCallToContact.execute({
      organizationId: request.redisData.organizationId,
      contactId: parseInt(request.body.contactId),
      sentByUserId: request.redisData.userId
    });
    return reply.status(201).send(result);
  }

  async makeCallToLead(request, reply) {
    const result = await this._makeCallToLead.execute({
      organizationId: request.redisData.organizationId,
      leadId: parseInt(request.body.leadId),
      sentByUserId: request.redisData.userId
    });
    return reply.status(201).send(result);
  }

  async uploadAttachments(request, reply) {
    const files = [];
    const parts = request.files();
    for await (const part of parts) {
      files.push(part);
    }
    const result = await this._uploadCommAttachment.execute({
      organizationId: request.redisData.organizationId,
      files
    });
    return reply.status(201).send(result);
  }

  async updateConversationTags(request, reply) {
    const result = await this._updateConversationTags.execute({
      organizationId: request.redisData.organizationId,
      conversationId: parseInt(request.params.id),
      tags: request.body.tags
    });
    return reply.send(result);
  }

  async getAvailablePhoneNumbers(request, reply) {
    const result = await this._getAvailablePhoneNumbers.execute({
      areaCode: request.query.areaCode,
      limit: parseInt(request.query.limit) || 20
    });
    return reply.send(result);
  }

  async registerA2p(request, reply) {
    const result = await this._registerA2p.execute({
      organizationId: request.redisData.organizationId,
      attestedByUserId: request.redisData.userId,
      ...request.body
    });
    return reply.status(201).send(result);
  }

  async getA2pRegistration(request, reply) {
    const result = await this._getA2pRegistration.execute({
      organizationId: request.redisData.organizationId
    });
    return reply.send(result);
  }

  async resubmitA2pCampaign(request, reply) {
    const result = await this._resubmitA2pCampaign.execute({
      organizationId: request.redisData.organizationId,
      attestedByUserId: request.redisData.userId,
      campaign: request.body.campaign
    });
    return reply.send(result);
  }

  async registerMockA2p(request, reply) {
    const result = await this._registerMockA2p.execute({
      organizationId: request.redisData.organizationId,
      attestedByUserId: request.redisData.userId,
      ...request.body
    });
    return reply.status(201).send(result);
  }
}
