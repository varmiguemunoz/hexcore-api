import { getPrismaClient } from './order-repository.helpers.js';

const NOT_DELETED = { deletedAt: null };

const ORDER_INCLUDE = {
  attorneyPartner: {
    select: { id: true, organizationName: true }
  },
  referringClinic: {
    select: { id: true, locationName: true }
  }
};

export class OrderRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findOrders({ organizationId, page = 1, limit = 10, search, status, orderType }, opts = {}) {
    const db = getPrismaClient(this._prisma, opts?.transaction);
    const orgId = parseInt(organizationId, 10);
    const offset = (page - 1) * limit;

    const where = { organizationId: orgId, ...NOT_DELETED };

    if (status && status !== 'all') where.status = status;
    if (orderType && orderType !== 'all') where.orderType = orderType;
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [count, rows] = await Promise.all([
      db.order.count({ where }),
      db.order.findMany({
        where,
        include: ORDER_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit
      })
    ]);

    return { count, rows };
  }

  async findOrderById(id, opts = {}) {
    const db = getPrismaClient(this._prisma, opts?.transaction);
    return db.order.findFirst({
      where: { id: parseInt(id, 10), ...NOT_DELETED },
      include: ORDER_INCLUDE
    });
  }

  async findOrderByIdAndOrg(id, organizationId, opts = {}) {
    const db = getPrismaClient(this._prisma, opts?.transaction);
    return db.order.findFirst({
      where: { id: parseInt(id, 10), organizationId: parseInt(organizationId, 10), ...NOT_DELETED },
      include: ORDER_INCLUDE
    });
  }

  async createOrder(data, opts = {}) {
    const db = getPrismaClient(this._prisma, opts?.transaction);
    return db.order.create({ data, include: ORDER_INCLUDE });
  }

  async updateOrder(id, organizationId, data, opts = {}) {
    const db = getPrismaClient(this._prisma, opts?.transaction);
    return db.order.updateMany({
      where: { id: parseInt(id, 10), organizationId: parseInt(organizationId, 10), ...NOT_DELETED },
      data
    });
  }

  async softDeleteOrder(id, organizationId, opts = {}) {
    const db = getPrismaClient(this._prisma, opts?.transaction);
    return db.order.updateMany({
      where: { id: parseInt(id, 10), organizationId: parseInt(organizationId, 10), ...NOT_DELETED },
      data: { deletedAt: new Date() }
    });
  }
}
