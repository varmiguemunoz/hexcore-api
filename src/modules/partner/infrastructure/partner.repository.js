import { getPrismaClient } from './partner-repository.helpers.js';

const SORTABLE_FIELDS = new Set([
  'createdAt',
  'updatedAt',
  'organizationName',
  'partnerType',
  'mainPhone',
  'generalEmail'
]);

const NOT_DELETED = { deletedAt: null };

const PARTNER_DETAIL_INCLUDE = {
  partnerContacts: {
    where: NOT_DELETED,
    include: { role: true },
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }]
  },
  practiceAreas: {
    include: { practiceArea: true },
    orderBy: { createdAt: 'asc' }
  }
};

export class PartnerRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  // ── PARTNER CRUD ─────────────────────────────────────────────────────

  async findPartners({
    organizationId,
    page = 1,
    limit = 10,
    search,
    status,
    sortBy = 'createdAt',
    sortOrder = 'DESC'
  }) {
    const orgId = parseInt(organizationId, 10);
    const where = { organizationId: orgId };
    if (status && status !== 'all') where.relationshipStatus = status;
    if (search) {
      where.OR = [
        { organizationName: { contains: search, mode: 'insensitive' } },
        { mainPhone: { contains: search, mode: 'insensitive' } },
        { generalEmail: { contains: search, mode: 'insensitive' } }
      ];
    }

    const orderField = SORTABLE_FIELDS.has(sortBy) ? sortBy : 'createdAt';
    const offset = (page - 1) * limit;

    const [count, rows] = await Promise.all([
      this._prisma.partner.count({ where }),
      this._prisma.partner.findMany({
        where,
        include: {
          partnerContacts: {
            where: NOT_DELETED,
            include: { role: true },
            take: 5,
            orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }]
          },
          practiceAreas: { include: { practiceArea: true } }
        },
        orderBy: { [orderField]: sortOrder.toLowerCase() },
        take: limit,
        skip: offset
      })
    ]);

    return { count, rows };
  }

  async findPartnerByOrgName(organizationName, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partner.findFirst({
      where: { organizationName, organizationId }
    });
  }

  async findExistingPartnerByName(organizationId, organizationName, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    return prisma.partner.findFirst({
      where: {
        organizationId,
        organizationName: { equals: organizationName, mode: 'insensitive' }
      }
    });
  }

  async findActivePartnerByEmail({ organizationId, email }, opts = {}) {
    if (!email) return null;
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partner.findFirst({
      where: {
        organizationId,
        generalEmail: { equals: String(email).trim().toLowerCase(), mode: 'insensitive' }
      }
    });
  }

  async findActivePartnerByPhone({ organizationId, phone }, opts = {}) {
    if (!phone) return null;
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partner.findFirst({
      where: { organizationId, mainPhone: String(phone).trim() }
    });
  }

  async findPartnerById(partnerId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partner.findFirst({
      where: { id: partnerId },
      include: PARTNER_DETAIL_INCLUDE
    });
  }

  async findPartnerByIdAndOrg(partnerId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partner.findFirst({
      where: { id: partnerId, organizationId },
      include: PARTNER_DETAIL_INCLUDE
    });
  }

  async createPartner(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partner.create({ data });
  }

  async updatePartner(partnerId, organizationId, data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partner.updateMany({
      where: { id: partnerId, organizationId },
      data
    });
  }

  async softDeletePartner(partnerId, organizationId, { updatedBy }, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    const now = new Date();
    await prisma.partnerContact.updateMany({
      where: { partnerId, organizationId },
      data: { deletedAt: now, updatedBy: updatedBy ?? null }
    });
    await prisma.partnerPracticeArea.deleteMany({ where: { partnerId, organizationId } });
    return prisma.partner.updateMany({
      where: { id: partnerId, organizationId },
      data: { deletedAt: now, updatedBy: updatedBy ?? null }
    });
  }

  // ── PARTNER CONTACTS (partner_contacts) ──────────────────────────────

  async findPartnerContacts(partnerId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partnerContact.findMany({
      where: { partnerId, organizationId },
      include: { role: true },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }]
    });
  }

  async findPrimaryPartnerContact(partnerId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partnerContact.findFirst({
      where: { partnerId, organizationId, isPrimary: true },
      include: { role: true }
    });
  }

  async findPartnerContactRoleById(roleId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partnerContactRole.findFirst({
      where: { id: roleId, active: true }
    });
  }

  async createPartnerContact(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partnerContact.create({ data, include: { role: true } });
  }

  async updatePartnerContact(contactId, organizationId, data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partnerContact.updateMany({
      where: { id: contactId, organizationId },
      data
    });
  }

  async clearPrimaryPartnerContacts(partnerId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partnerContact.updateMany({
      where: { partnerId, organizationId, isPrimary: true },
      data: { isPrimary: false }
    });
  }

  async softDeletePartnerContacts(partnerId, organizationId, { updatedBy }, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partnerContact.updateMany({
      where: { partnerId, organizationId },
      data: { deletedAt: new Date(), updatedBy: updatedBy ?? null }
    });
  }

  async replacePartnerContacts({ partnerId, organizationId, createdBy, contacts }, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    await prisma.partnerContact.updateMany({
      where: { partnerId, organizationId },
      data: { deletedAt: new Date(), updatedBy: createdBy }
    });

    const created = [];
    let primaryAssigned = false;

    for (const contact of contacts) {
      const wantsPrimary = contact.isPrimary === true && !primaryAssigned;
      if (wantsPrimary) {
        await this.clearPrimaryPartnerContacts(partnerId, organizationId, { transaction: opts.transaction });
        primaryAssigned = true;
      }

      const row = await this.createPartnerContact(
        {
          organizationId,
          partnerId,
          roleId: contact.roleId,
          firstName: contact.firstName,
          lastName: contact.lastName,
          directPhone: contact.directPhone ?? null,
          directEmail: contact.directEmail ? String(contact.directEmail).trim().toLowerCase() : null,
          isPrimary: wantsPrimary,
          createdBy,
          updatedBy: null
        },
        opts
      );
      created.push(row);
    }

    return created;
  }

  // ── PRACTICE AREAS (partner_practice_areas) ──────────────────────────

  async replacePartnerPracticeAreas({ partnerId, organizationId, practiceAreaIds }, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    const normalizedIds = [...new Set((practiceAreaIds || []).map(Number).filter(Number.isInteger))];

    await prisma.partnerPracticeArea.deleteMany({ where: { partnerId, organizationId } });

    if (normalizedIds.length === 0) return [];

    await prisma.partnerPracticeArea.createMany({
      data: normalizedIds.map((practiceAreaId) => ({
        partnerId,
        organizationId,
        practiceAreaId
      })),
      skipDuplicates: true
    });

    return prisma.partnerPracticeArea.findMany({
      where: { partnerId, organizationId },
      include: { practiceArea: true },
      orderBy: { createdAt: 'asc' }
    });
  }

  async findActivePracticeAreas(opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.practiceArea.findMany({
      where: { active: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }]
    });
  }

  async findActivePartnerContactRoles(opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partnerContactRole.findMany({
      where: { active: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }]
    });
  }

  async findPracticeAreasByIds(ids, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    const normalizedIds = [...new Set((ids || []).map(Number).filter(Number.isInteger))];
    if (normalizedIds.length === 0) return [];
    return prisma.practiceArea.findMany({
      where: { id: { in: normalizedIds }, active: true }
    });
  }

  // ── ORGANIZATION / HIERARCHY ─────────────────────────────────────────

  async findPartnerOrganization(partnerId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.partner.findFirst({
      where: { id: partnerId, organizationId },
      select: {
        id: true,
        organizationName: true,
        partnerType: true,
        mainPhone: true,
        faxNumber: true,
        generalEmail: true,
        websiteUrl: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        zipCode: true,
        updatedAt: true
      }
    });
  }

  async updatePartnerOrganization(partnerId, organizationId, data, opts = {}) {
    return this.updatePartner(partnerId, organizationId, data, opts);
  }

  async findPartnerHierarchyById(partnerId, organizationId, opts = {}) {
    return this.findPartnerByIdAndOrg(partnerId, organizationId, opts);
  }

  async findPartnerActivities(partnerId, organizationId, { limit = 20 } = {}, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.activity.findMany({
      where: { organizationId, entityType: 'partner', entityId: partnerId },
      include: { user: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit
    });
  }
}
