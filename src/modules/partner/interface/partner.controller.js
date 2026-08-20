export class PartnerController {
  constructor({
    getAllPartnersCmd,
    getPartnerByIdCmd,
    getPartnerHierarchyByIdCmd,
    getPartnerReferralStatsCmd,
    createPartnerCmd,
    updatePartnerCmd,
    deletePartnerCmd,
    bulkDeletePartnerCmd,
    updatePartnerOrganizationCmd,
    updatePartnerContactCmd,
    updatePartnerProfileCmd,
    getPartnerCatalogsCmd
  }) {
    this._getAll = getAllPartnersCmd;
    this._getById = getPartnerByIdCmd;
    this._getHierarchyById = getPartnerHierarchyByIdCmd;
    this._getReferralStats = getPartnerReferralStatsCmd;
    this._create = createPartnerCmd;
    this._update = updatePartnerCmd;
    this._delete = deletePartnerCmd;
    this._bulkDelete = bulkDeletePartnerCmd;
    this._updateOrganization = updatePartnerOrganizationCmd;
    this._updateContact = updatePartnerContactCmd;
    this._updateProfile = updatePartnerProfileCmd;
    this._getCatalogs = getPartnerCatalogsCmd;

    for (const m of [
      'getPartnerCatalogs',
      'getAllPartners',
      'getPartnerById',
      'getPartnerHierarchyById',
      'getPartnerReferralStats',
      'createPartner',
      'updatePartner',
      'deletePartner',
      'bulkDeletePartners',
      'updatePartnerOrganization',
      'updatePartnerContact',
      'updatePartnerProfile'
    ])
      this[m] = this[m].bind(this);
  }

  async getPartnerCatalogs(_request, reply) {
    const data = await this._getCatalogs.execute();
    return reply.code(200).send({ success: true, message: 'Partner catalogs fetched successfully', data });
  }

  async getAllPartners(request, reply) {
    const data = await this._getAll.execute({ ...request.query, organizationId: request.redisData.organizationId });
    return reply.code(200).send({ success: true, message: 'Partners fetched successfully', data });
  }

  async getPartnerById(request, reply) {
    const data = await this._getById.execute({
      partnerId: Number(request.params.id),
      organizationId: request.redisData.organizationId
    });
    return reply.code(200).send({ success: true, message: 'Partner fetched successfully', data });
  }

  async getPartnerHierarchyById(request, reply) {
    const data = await this._getHierarchyById.execute({
      partnerId: Number(request.params.id),
      organizationId: request.redisData.organizationId
    });
    return reply.code(200).send({ success: true, message: 'Partner hierarchy fetched successfully', data });
  }

  async getPartnerReferralStats(request, reply) {
    const data = await this._getReferralStats.execute({
      partnerId: Number(request.params.id),
      organizationId: request.redisData.organizationId
    });
    return reply.code(200).send({ success: true, message: 'Partner referral stats fetched successfully', data });
  }

  async createPartner(request, reply) {
    const data = await this._create.execute({
      ...request.body,
      organizationId: request.redisData.organizationId,
      createdBy: request.redisData.userId
    });
    return reply.code(201).send({ success: true, message: 'Partner created successfully', data });
  }

  async updatePartner(request, reply) {
    const data = await this._update.execute({
      id: Number(request.params.id),
      organizationId: request.redisData.organizationId,
      ...request.body,
      updatedBy: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Partner updated successfully', data });
  }

  async deletePartner(request, reply) {
    await this._delete.execute({
      partnerId: Number(request.params.id),
      organizationId: request.redisData.organizationId,
      deletedBy: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Partner deleted successfully' });
  }

  async bulkDeletePartners(request, reply) {
    const data = await this._bulkDelete.execute({
      partnerIds: request.body.partnerIds,
      organizationId: request.redisData.organizationId,
      deletedBy: request.redisData.userId
    });

    return reply.code(200).send({
      success: true,
      message: 'Bulk partner delete processed successfully',
      data
    });
  }

  async updatePartnerOrganization(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._updateOrganization.execute({
      partnerId: Number(request.params.id),
      organizationId,
      updatedBy: userId,
      ...request.body
    });
    return reply.code(200).send({
      success: true,
      message: 'Partner organization updated successfully',
      data
    });
  }

  async updatePartnerContact(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._updateContact.execute({
      partnerId: Number(request.params.id),
      organizationId,
      updatedBy: userId,
      ...request.body
    });
    return reply.code(200).send({
      success: true,
      message: 'Partner contact updated successfully',
      data
    });
  }

  async updatePartnerProfile(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._updateProfile.execute({
      partnerId: Number(request.params.id),
      organizationId,
      updatedBy: userId,
      ...request.body
    });
    return reply.code(200).send({
      success: true,
      message: 'Partner profile updated successfully',
      data
    });
  }
}
