import { DEFAULT_LIST_ORDER_BY, getPrismaClient } from './scheduling-repository.helpers.js';

const APPOINTMENT_FIELDS = new Set([
  'organizationId',
  'patientId',
  'caseId',
  'leadId',
  'providerId',
  'clinicLocationId',
  'appointmentTypeId',
  'appointmentDate',
  'startTime',
  'endTime',
  'title',
  'durationMinutes',
  'status',
  'notes',
  'cancelledAt',
  'cancelledBy',
  'cancellationReason',
  'deletedAt',
  'createdBy',
  'updatedBy'
]);

const sanitizeAppointmentData = (data) =>
  Object.fromEntries(Object.entries(data).filter(([k]) => APPOINTMENT_FIELDS.has(k)));

const CONTACT_SELECT = { id: true, firstName: true, lastName: true, phone: true, email: true };

const BASE_INCLUDE = {
  patient: { select: CONTACT_SELECT },
  // Lead appointments store leadId instead of patientId — include the lead's patient so
  // downstream code can resolve the recipient email regardless of which FK is set.
  lead: { include: { patient: { select: CONTACT_SELECT } } },
  provider: { select: { id: true, name: true, phone: true, role: true, specialty: true } },
  clinicLocation: { select: { id: true, name: true, address: true, phone: true, email: true } },
  appointmentTypeRef: { select: { id: true, name: true, color: true, duration: true } }
};

const PROVIDER_LOCATION_INCLUDE = {
  providerLocations: {
    include: {
      clinicLocation: {
        select: { id: true, name: true, address: true, phone: true, email: true }
      }
    }
  }
};

export class SchedulingRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  // ── Appointments ─────────────────────────────────────────────────────────────

  async findAppointments({ organizationId, page = 1, limit = 10, date, providerId, status, search }) {
    const where = { organizationId };

    if (date) where.appointmentDate = date;
    if (providerId) where.providerId = providerId;
    if (status) where.status = status;
    if (search) where.title = { contains: search, mode: 'insensitive' };

    const offset = (page - 1) * limit;

    const [count, rows] = await Promise.all([
      this._prisma.appointment.count({ where }),
      this._prisma.appointment.findMany({
        where,
        include: BASE_INCLUDE,
        orderBy: [{ appointmentDate: 'asc' }, { startTime: 'asc' }],
        take: limit,
        skip: offset
      })
    ]);

    return { count, rows };
  }

  async findAppointmentById(appointmentId, organizationId) {
    const appt = await this._prisma.appointment.findFirst({
      where: { id: appointmentId, organizationId },
      include: BASE_INCLUDE
    });
    return appt;
  }

  async findAppointmentsByRange({ organizationId, startDate, endDate, providerIds, page = 1, limit = 200 }) {
    const where = {
      organizationId,
      appointmentDate: { gte: startDate, lte: endDate }
    };

    if (providerIds?.length) where.providerId = { in: providerIds };

    const offset = (page - 1) * limit;

    const [count, rows] = await Promise.all([
      this._prisma.appointment.count({ where }),
      this._prisma.appointment.findMany({
        where,
        include: BASE_INCLUDE,
        orderBy: [{ appointmentDate: 'asc' }, { startTime: 'asc' }],
        take: limit,
        skip: offset
      })
    ]);

    return { rows, count, page, limit, hasMore: offset + rows.length < count };
  }

  async findConflict({ organizationId, providerId, date, startTime, endTime, excludeId = null }) {
    const where = {
      providerId,
      status: { not: 'cancelled' },
      appointmentDate: new Date(date),
      OR: [
        { startTime: { gte: startTime, lt: endTime } },
        { endTime: { gt: startTime, lte: endTime } },
        { startTime: { lte: startTime }, endTime: { gte: endTime } }
      ]
    };
    if (organizationId) where.organizationId = organizationId;
    if (excludeId) where.id = { not: excludeId };

    return this._prisma.appointment.findFirst({
      where,
      select: { id: true, appointmentDate: true, startTime: true, endTime: true }
    });
  }

  async createAppointment(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.appointment.create({ data: sanitizeAppointmentData(data) });
  }

  async updateAppointment(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.appointment.updateMany({ where: options.where, data: sanitizeAppointmentData(data) });
  }

  // ── Providers ─────────────────────────────────────────────────────────────────

  async findProviders(organizationId, { page = 1, limit = 10 } = {}) {
    const where = { organizationId };
    const offset = (page - 1) * limit;

    const [count, rows] = await Promise.all([
      this._prisma.schProvider.count({ where }),
      this._prisma.schProvider.findMany({
        where,
        orderBy: DEFAULT_LIST_ORDER_BY,
        take: limit,
        skip: offset
      })
    ]);

    return { count, rows };
  }

  async findProvidersWithLocation(organizationId, { page = 1, limit = 10 } = {}) {
    const where = { organizationId };
    const offset = (page - 1) * limit;

    const [count, rows] = await Promise.all([
      this._prisma.schProvider.count({ where }),
      this._prisma.schProvider.findMany({
        where,
        include: PROVIDER_LOCATION_INCLUDE,
        orderBy: DEFAULT_LIST_ORDER_BY,
        take: limit,
        skip: offset
      })
    ]);

    return { count, rows };
  }

  async findProviderById(providerId, organizationId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schProvider.findFirst({ where: { id: providerId, organizationId } });
  }

  async findProviderByIdWithLocation(providerId, organizationId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schProvider.findFirst({
      where: { id: providerId, organizationId },
      include: PROVIDER_LOCATION_INCLUDE
    });
  }

  async updateProvider(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schProvider.updateMany({ where: options.where, data });
  }

  async countActiveAppointmentsByProvider({ organizationId, providerId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.appointment.count({ where: { organizationId, providerId } });
  }

  async createProvider(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schProvider.create({ data });
  }

  async createProviderLocation({ organizationId, providerId, clinicLocationId, isPrimary = true }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schProviderLocation.create({
      data: { organizationId, providerId, clinicLocationId, isPrimary }
    });
  }

  async upsertProviderLocation({ organizationId, providerId, clinicLocationId, isPrimary = true }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schProviderLocation.upsert({
      where: { providerId_clinicLocationId: { providerId, clinicLocationId } },
      update: { isPrimary },
      create: { organizationId, providerId, clinicLocationId, isPrimary }
    });
  }

  async deleteProviderLocations(providerId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.schProviderLocation.deleteMany({ where: { providerId } });
  }

  // ── Patient ───────────────────────────────────────────────────────────────────

  async findPatientById(patientId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.patient.findFirst({
      where: { id: patientId },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true }
    });
  }

  // Returns the lead together with its linked patient — used to resolve recipient
  // contact info when an appointment is booked against a lead (no direct patientId).
  async findLeadWithPatientById(leadId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.lead.findFirst({
      where: { id: leadId },
      include: { patient: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } } }
    });
  }

  // ── Activities ────────────────────────────────────────────────────────────────

  async createActivity(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.activity.create({ data });
  }
}
