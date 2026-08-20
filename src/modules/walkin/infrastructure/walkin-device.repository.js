import { getPrismaClient } from './walkin-repository.helpers.js';

const DEVICE_SELECT = {
  id: true,
  organizationId: true,
  clinicLocationId: true,
  label: true,
  role: true,
  rawToken: true,
  lastSeenAt: true,
  revokedAt: true,
  createdAt: true,
  updatedAt: true,
  clinicLocation: { select: { id: true, name: true } }
};

export class WalkinDeviceRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async createDevice(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.walkinDevice.create({ data, select: DEVICE_SELECT });
  }

  async findDeviceById(id, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.walkinDevice.findFirst({
      where: { id, organizationId },
      select: DEVICE_SELECT
    });
  }

  async findDeviceByTokenHash(tokenHash, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.walkinDevice.findFirst({
      where: { tokenHash, revokedAt: null },
      select: DEVICE_SELECT
    });
  }

  async findDevicesByOrganization({ organizationId, clinicLocationId }, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    const where = { organizationId };
    if (clinicLocationId) where.clinicLocationId = clinicLocationId;
    return prisma.walkinDevice.findMany({
      where,
      select: DEVICE_SELECT,
      orderBy: { createdAt: 'desc' }
    });
  }

  async revokeDevice(id, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.walkinDevice.update({
      where: { id },
      data: { revokedAt: new Date(), rawToken: null },
      select: DEVICE_SELECT
    });
  }
}
