export class ContactController {
  constructor({
    getContactsCmd,
    getContactDetailsCmd,
    createPersonalContactCmd,
    createBusinessContactCmd,
    updateContactCmd,
    deleteContactCmd,
    searchContactsCmd,
    addContactInteractionCmd,
    getContactTypesCmd,
    getCompanyTypesCmd,
    getAttorneysCmd
  }) {
    this._getContacts = getContactsCmd;
    this._getContactDetails = getContactDetailsCmd;
    this._createPersonal = createPersonalContactCmd;
    this._createBusiness = createBusinessContactCmd;
    this._updateContact = updateContactCmd;
    this._deleteContact = deleteContactCmd;
    this._searchContacts = searchContactsCmd;
    this._addInteraction = addContactInteractionCmd;
    this._getContactTypes = getContactTypesCmd;
    this._getCompanyTypes = getCompanyTypesCmd;
    this._getAttorneys = getAttorneysCmd;

    for (const m of [
      'getContacts',
      'getContactDetails',
      'createPersonalContact',
      'createBusinessContact',
      'updateContact',
      'deleteContact',
      'searchContacts',
      'addContactInteraction',
      'getContactTypes',
      'getCompanyTypes',
      'getAttorneys'
    ])
      this[m] = this[m].bind(this);
  }

  async getContacts(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getContacts.execute({
      organizationId,
      page: parseInt(request.query.page) || 1,
      limit: parseInt(request.query.limit) || 10,
      search: request.query.search,
      type: request.query.type,
      companyType: request.query.companyType,
      source: request.query.source,
      sortBy: request.query.sortBy || 'createdAt',
      sortOrder: request.query.sortOrder || 'desc'
    });
    return reply.code(200).send({ success: true, data });
  }

  async getContactDetails(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getContactDetails.execute({ contactId: request.params.id, organizationId });
    return reply.code(200).send({ success: true, data });
  }

  async createPersonalContact(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._createPersonal.execute({ ...request.body, organizationId, createdBy: userId });
    return reply.code(201).send({ success: true, message: 'Personal contact created successfully', data });
  }

  async createBusinessContact(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._createBusiness.execute({ ...request.body, organizationId, createdBy: userId });
    return reply.code(201).send({ success: true, message: 'Business contact created successfully', data });
  }

  async updateContact(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._updateContact.execute({
      ...request.body,
      contactId: request.params.id,
      organizationId,
      updatedBy: userId
    });
    return reply.code(200).send({ success: true, message: 'Contact updated successfully', data });
  }

  async deleteContact(request, reply) {
    const { organizationId, userId } = request.redisData;
    await this._deleteContact.execute({ contactId: request.params.id, organizationId, deletedBy: userId });
    return reply.code(200).send({ success: true, message: 'Contact deleted successfully' });
  }

  async searchContacts(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._searchContacts.execute({
      organizationId,
      email: request.query.email,
      phone: request.query.phone,
      name: request.query.name,
      type: request.query.type,
      limit: parseInt(request.query.limit) || 10
    });
    return reply.code(200).send({ success: true, data });
  }

  async addContactInteraction(request, reply) {
    const { organizationId, userId } = request.redisData;
    const occurredAt = request.body.occurredAt || new Date();
    const data = await this._addInteraction.execute({
      contactId: request.params.id,
      organizationId,
      createdBy: userId,
      action: request.body.action,
      description: request.body.description,
      occurredAt,
      metadata: request.body.metadata
    });
    return reply.code(201).send({ success: true, message: 'Interaction added successfully', data });
  }

  async getContactTypes(_request, reply) {
    const data = await this._getContactTypes.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getCompanyTypes(_request, reply) {
    const data = await this._getCompanyTypes.execute();
    return reply.code(200).send({ success: true, data });
  }

  async getAttorneys(request, reply) {
    const { organizationId } = request.redisData;
    const data = await this._getAttorneys.execute({
      organizationId,
      limit: parseInt(request.query.limit) || 100,
      search: request.query.search,
      sortBy: request.query.sortBy || 'contactPersonName',
      sortOrder: request.query.sortOrder || 'asc'
    });
    return reply.code(200).send({ success: true, message: `Found ${data.length} attorneys`, data });
  }
}
