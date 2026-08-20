import { getPrismaClient } from './walkin-repository.helpers.js';

const QUEUE_ENTRY_INCLUDE = {
  patient: {
    select: { id: true, firstName: true, middleName: true, lastName: true, phone: true, email: true }
  },
  lead: { select: { id: true, statusId: true } },
  provider: { select: { id: true, name: true } },
  clinicLocation: { select: { id: true, name: true } },
  resultingAppointment: { select: { id: true, appointmentDate: true, startTime: true } }
};

export class WalkinQueueRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async createEntry(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.walkinQueue.create({ data, include: QUEUE_ENTRY_INCLUDE });
  }

  async findEntryById(id, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.walkinQueue.findFirst({
      where: { id, organizationId },
      include: QUEUE_ENTRY_INCLUDE
    });
  }

  async findQueue({ organizationId, clinicLocationId, providerId, status, page = 1, limit = 50 }, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    const where = { organizationId };
    if (clinicLocationId) where.clinicLocationId = clinicLocationId;
    if (providerId) where.providerId = providerId;
    if (status) where.status = Array.isArray(status) ? { in: status } : status;

    const [count, rows] = await Promise.all([
      prisma.walkinQueue.count({ where }),
      prisma.walkinQueue.findMany({
        where,
        include: QUEUE_ENTRY_INCLUDE,
        orderBy: [{ status: 'asc' }, { checkInAt: 'asc' }],
        skip: (page - 1) * limit,
        take: limit
      })
    ]);

    return { count, rows };
  }

  async updateEntry(id, data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.walkinQueue.update({ where: { id }, data, include: QUEUE_ENTRY_INCLUDE });
  }

  async findPatientByPhone(organizationId, phone, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    if (!phone) return null;
    return prisma.patient.findFirst({
      where: { organizationId, phone, deletedAt: null },
      select: { id: true, firstName: true, lastName: true, phone: true, email: true }
    });
  }

  async findClinicLocation(clinicLocationId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.schClinicLocation.findFirst({
      where: { id: clinicLocationId, organizationId, deletedAt: null },
      select: { id: true, name: true, organizationId: true }
    });
  }

  async findOrganization(organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.organization.findFirst({
      where: { id: organizationId, active: true, deletedAt: null },
      select: { id: true, featureToggles: true }
    });
  }
}
