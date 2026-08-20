import { getPrismaClient } from './lead-repository.helpers.js';

export class LeadContactRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async createContact(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.contact.create({ data });
  }

  async findPersonalContactByName(organizationId, name, opts = {}) {
    const parts = name.trim().split(/\s+/);
    const first = parts[0] || '';
    const last = parts.slice(1).join(' ') || '';

    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.contact.findFirst({
      where: {
        organizationId,
        type: 'personal',
        active: true,
        OR: [
          {
            firstName: { contains: first, mode: 'insensitive' },
            lastName: { contains: last, mode: 'insensitive' }
          },
          { firstName: { contains: name, mode: 'insensitive' } },
          { lastName: { contains: name, mode: 'insensitive' } }
        ]
      }
    });
  }

  async findBusinessContactByName(organizationId, name, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.contact.findFirst({
      where: {
        organizationId,
        type: 'business',
        active: true,
        OR: [
          { companyName: { contains: name, mode: 'insensitive' } },
          { contactPersonName: { contains: name, mode: 'insensitive' } }
        ]
      }
    });
  }

  async findActiveReferralContactById(contactId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.contact.findFirst({ where: { id: contactId, organizationId, active: true } });
  }

  async findActivePartnerContactByPartnerId(partnerId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.contact.findFirst({
      where: { sourceId: partnerId, organizationId, type: 'partner', active: true },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }]
    });
  }

  async searchExistingContacts({ organizationId, email, phone, type }) {
    const where = { organizationId, active: true };
    if (type) where.type = type;

    if (email || phone) {
      const orFilters = [];
      if (email) orFilters.push({ email });
      if (phone) orFilters.push({ phone });
      where.OR = orFilters;
    }

    return this._prisma.contact.findMany({
      where,
      select: {
        id: true,
        type: true,
        firstName: true,
        lastName: true,
        companyName: true,
        email: true,
        phone: true
      },
      take: 10
    });
  }

  async findReferralSources({ organizationId, search, type }) {
    const where = { organizationId };
    if (type) where.partnerType = type;

    if (search) {
      where.OR = [{ organizationName: { contains: search, mode: 'insensitive' } }];
    }

    return this._prisma.partner.findMany({
      where,
      select: {
        id: true,
        organizationName: true,
        partnerType: true,
        mainPhone: true,
        generalEmail: true
      },
      take: 10,
      orderBy: { organizationName: 'asc' }
    });
  }

  async findAttorneyContact(attorneyId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.contact.findFirst({
      where: {
        id: attorneyId,
        organizationId,
        type: 'business',
        companyType: { in: ['Attorney', 'Law Firm'] },
        active: true
      }
    });
  }
}
