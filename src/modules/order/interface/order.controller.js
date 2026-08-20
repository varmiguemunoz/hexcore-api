export class OrderController {
  constructor({ getAllOrdersCmd, getOrderByIdCmd, createOrderCmd, updateOrderCmd, updateOrderStatusCmd, deleteOrderCmd, pdfService }) {
    this._getAll = getAllOrdersCmd;
    this._getById = getOrderByIdCmd;
    this._create = createOrderCmd;
    this._update = updateOrderCmd;
    this._updateStatus = updateOrderStatusCmd;
    this._delete = deleteOrderCmd;
    this._pdfService = pdfService;

    for (const m of ['getAllOrders', 'getOrderById', 'createOrder', 'updateOrder', 'updateOrderStatus', 'deleteOrder', 'getOrderPdf']) {
      this[m] = this[m].bind(this);
    }
  }

  async getAllOrders(request, reply) {
    const data = await this._getAll.execute({
      ...request.query,
      organizationId: request.redisData.organizationId
    });
    return reply.code(200).send({ success: true, message: 'Orders fetched successfully', data });
  }

  async getOrderById(request, reply) {
    const data = await this._getById.execute({
      id: Number(request.params.id),
      organizationId: request.redisData.organizationId
    });
    return reply.code(200).send({ success: true, message: 'Order fetched successfully', data });
  }

  async createOrder(request, reply) {
    const data = await this._create.execute({
      ...request.body,
      organizationId: request.redisData.organizationId,
      createdBy: request.redisData.userId
    });
    return reply.code(201).send({ success: true, message: 'Order created successfully', data });
  }

  async updateOrder(request, reply) {
    const data = await this._update.execute({
      id: Number(request.params.id),
      organizationId: request.redisData.organizationId,
      ...request.body
    });
    return reply.code(200).send({ success: true, message: 'Order updated successfully', data });
  }

  async updateOrderStatus(request, reply) {
    const data = await this._updateStatus.execute({
      id: Number(request.params.id),
      organizationId: request.redisData.organizationId,
      status: request.body.status
    });
    return reply.code(200).send({ success: true, message: 'Order status updated successfully', data });
  }

  async deleteOrder(request, reply) {
    await this._delete.execute({
      id: Number(request.params.id),
      organizationId: request.redisData.organizationId
    });
    return reply.code(200).send({ success: true, message: 'Order deleted successfully' });
  }

  async getOrderPdf(request, reply) {
    const order = await this._getById.execute({
      id: Number(request.params.id),
      organizationId: request.redisData.organizationId
    });

    const pdfBuffer = await this._pdfService.generateOrderPdf(order);

    return reply
      .code(200)
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `inline; filename="order-${order.id}.pdf"`)
      .send(pdfBuffer);
  }
}
