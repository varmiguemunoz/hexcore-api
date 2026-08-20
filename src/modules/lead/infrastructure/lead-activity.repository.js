import { getPrismaClient } from './lead-repository.helpers.js';

export class LeadActivityRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  // ── ORGANIZATION ─────────────────────────────────────────────────────

  async findOrganization(organizationId) {
    return this._prisma.organization.findFirst({
      where: { id: organizationId, active: true },
      select: { ownerId: true }
    });
  }

  async findUserById(userId) {
    return this._prisma.user.findFirst({
      where: { id: userId, status: 'active' },
      select: { id: true, firstName: true, lastName: true, email: true }
    });
  }

  async findActiveOrgUserById(userId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.organizationUser.findFirst({
      where: {
        userId,
        organizationId,
        inviteStatus: 'accepted'
      },
      include: { user: { select: { id: true } } }
    });
  }

  // ── ACTIVITY ──────────────────────────────────────────────────────────

  async logActivity(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.activity.create({ data });
  }
}
