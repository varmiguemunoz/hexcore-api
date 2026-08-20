import { DEFAULT_LIST_ORDER_BY, getPrismaClient } from './scheduling-repository.helpers.js';

export class SchedulingConfigRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  // ── Clinic Locations ──────────────────────────────────────────────────────────

  async findClinicLocations({ organizationId, status, page = 1, limit = 10, search = '' }) {
    const where = { organizationId };
    if (status === 'false') where.deletedAt = { not: null };
    if (search) where.name = { contains: search, mode: 'insensitive' };

    const offset = (page - 1) * limit;

    const [count, rows] = await Promise.all([
      this._prisma.schClinicLocation.count({ where }),
      this._prisma.schClinicLocation.findMany({
        where,
        orderBy: DEFAULT_LIST_ORDER_BY,
        take: limit,
        skip: offset
      })
    ]);

    return { count, rows };
  }

  async createClinicLocation(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schClinicLocation.create({ data });
  }

  async findClinicLocationById(clinicLocationId, organizationId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schClinicLocation.findFirst({
      where: { id: clinicLocationId, organizationId }
    });
  }

  async updateClinicLocation(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schClinicLocation.updateMany({ where: options.where, data });
  }

  // ── Appointment Types ─────────────────────────────────────────────────────────

  async findAppointmentTypeByCode(code, organizationId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schAppointmentType.findFirst({
      where: { code, organizationId }
    });
  }

  async findAppointmentTypeById(appointmentTypeId, organizationId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schAppointmentType.findFirst({
      where: { id: appointmentTypeId, organizationId }
    });
  }

  async findAppointmentTypes(organizationId, { page = 1, limit = 10 } = {}) {
    const where = { organizationId };
    const offset = (page - 1) * limit;

    const [count, rows] = await Promise.all([
      this._prisma.schAppointmentType.count({ where }),
      this._prisma.schAppointmentType.findMany({
        where,
        orderBy: DEFAULT_LIST_ORDER_BY,
        take: limit,
        skip: offset
      })
    ]);

    return { count, rows };
  }

  async updateAppointmentType(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schAppointmentType.updateMany({ where: options.where, data });
  }

  async createAppointmentType(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schAppointmentType.create({ data });
  }
}
