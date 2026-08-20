import { getPrismaClient } from './lead-repository.helpers.js';

export class LeadRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  // ── LEAD CRUD ─────────────────────────────────────────────────────────

  async findLeads({ organizationId, page = 1, limit = 10, search, status, assignedTo, includeConverted = false }) {
    const where = { organizationId };

    if (status && status !== 'all') {
      // LeadStatus is now global — no organizationId filter
      const statusRecord = await this._prisma.leadStatus.findFirst({
        where: { code: status },
        select: { id: true }
      });
      if (statusRecord) where.statusId = statusRecord.id;
    } else if (!includeConverted) {
      const convertedStatus = await this._prisma.leadStatus.findFirst({
        where: { code: 'converted' },
        select: { id: true }
      });
      if (convertedStatus) where.statusId = { not: convertedStatus.id };
    }

    if (assignedTo) where.assignedIntakeCoordinatorId = assignedTo;

    if (search) {
      where.patient = {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { middleName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } }
        ]
      };
    }

    const [count, rows] = await Promise.all([
      this._prisma.lead.count({ where }),
      this._prisma.lead.findMany({
        where,
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              middleName: true,
              lastName: true,
              preferredLanguage: true,
              preferredContact: true,
              maritalStatus: true,
              last4DigitsOfSSN: true,
              emergencyContactName: true,
              emergencyContactPhone: true,
              emergencyContactRelation: true,
              gender: true,
              email: true,
              phone: true,
              dateOfBirth: true,
              address: true,
              city: true,
              state: true,
              zipCode: true
            }
          },
          assignedIntakeCoordinator: {
            select: { id: true, firstName: true, lastName: true, email: true }
          },
          referralPartner: {
            select: { id: true, partnerType: true, organizationName: true, mainPhone: true, generalEmail: true }
          },
          status: {
            select: { id: true, code: true, name: true, color: true }
          },
          source: {
            select: { id: true, code: true, name: true }
          },
          marketingChannel: {
            select: { id: true, code: true, name: true }
          }
        },
        orderBy: { updatedAt: 'desc' },
        take: limit,
        skip: (page - 1) * limit
      })
    ]);

    return { count, rows };
  }

  async findLeadById(leadId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.lead.findFirst({ where: { id: leadId, organizationId } });
  }

  async findActiveLeadDuplicateByContact({ organizationId, email, phone }, opts = {}) {
    const patientOR = [];
    if (email) patientOR.push({ email: { equals: String(email).trim().toLowerCase(), mode: 'insensitive' } });
    if (phone) patientOR.push({ phone: String(phone).trim() });
    if (!patientOR.length) return null;

    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.lead.findFirst({
      where: {
        organizationId,
        // `active` removed — Patient uses `deletedAt` for soft delete
        patient: { deletedAt: null, organizationId, OR: patientOR }
      },
      include: { patient: { select: { id: true, email: true, phone: true } } },
      orderBy: { updatedAt: 'desc' }
    });
  }

  async findLeadWithPatient(leadId, organizationIdOrOpts = null, opts = {}) {
    const organizationId =
      organizationIdOrOpts && typeof organizationIdOrOpts === 'object' ? null : organizationIdOrOpts;
    const resolvedOpts = organizationIdOrOpts && typeof organizationIdOrOpts === 'object' ? organizationIdOrOpts : opts;

    const where = { id: leadId };
    if (organizationId) where.organizationId = organizationId;

    const prisma = getPrismaClient(this._prisma, resolvedOpts.transaction);
    return prisma.lead.findFirst({
      where,
      include: {
        patient: true,
        source: { select: { id: true, name: true, code: true, triggersField: true } },
        marketingChannel: { select: { id: true, name: true } }
      }
    });
  }

  async findLeadHierarchyById(leadId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.lead.findFirst({
      where: { id: leadId, organizationId },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            middleName: true,
            lastName: true,
            preferredLanguage: true,
            preferredContact: true,
            maritalStatus: true,
            last4DigitsOfSSN: true,
            emergencyContactName: true,
            emergencyContactPhone: true,
            emergencyContactRelation: true,
            gender: true,
            email: true,
            phone: true,
            dateOfBirth: true,
            address: true,
            city: true,
            state: true,
            zipCode: true
          }
        },
        organization: {
          select: {
            id: true,
            companyName: true,
            email: true,
            phone: true,
            address: true,
            city: true,
            state: true,
            zipCode: true,
            taxId: true,
            website: true,
            legalName: true,
            currency: true,
            timezone: true,
            businessType: true
          }
        },
        assignedIntakeCoordinator: {
          select: { id: true, firstName: true, lastName: true, email: true }
        },
        referralPartner: {
          select: { id: true, partnerType: true, organizationName: true, mainPhone: true, generalEmail: true }
        },
        attorneyPartner: {
          select: { id: true, partnerType: true, organizationName: true, mainPhone: true, generalEmail: true }
        },
        status: {
          select: { id: true, code: true, name: true, color: true }
        }
      }
    });
  }

  async createLead(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.lead.create({ data });
  }

  async updateLead(leadId, data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.lead.updateMany({ where: { id: leadId }, data });
  }

  async softDeleteLead(leadId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.lead.updateMany({
      where: { id: leadId },
      data: { deletedAt: new Date() }
    });
  }

  async getLeadWithPatientById(leadId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.lead.findFirst({ where: { id: leadId }, include: { patient: true } });
  }

  // ── PATIENT ──────────────────────────────────────────────────────────

  async findPatientByEmail(organizationId, email, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    // `active` removed — Patient uses `deletedAt` for soft delete
    return prisma.patient.findFirst({ where: { organizationId, email } });
  }

  async findExistingLead(organizationId, patientId, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    return prisma.lead.findFirst({
      where: { organizationId, patientId },
      orderBy: { updatedAt: 'desc' }
    });
  }

  async createPatient(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.patient.create({ data });
  }

  async updatePatient(patientId, data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.patient.updateMany({ where: { id: patientId }, data });
  }

  async logActivity(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.activity.create({ data });
  }

  // ── LEAD COUNT ────────────────────────────────────────────────────────

  async countLeads(organizationId) {
    return this._prisma.lead.count({ where: { organizationId } });
  }

  // ── LEADSTATUS HELPERS ────────────────────────────────────────────────

  async findLeadStatusByCode(code) {
    // LeadStatus is now global — organizationId removed
    return this._prisma.leadStatus.findFirst({ where: { code } });
  }

  async findLeadStatusById(id) {
    return this._prisma.leadStatus.findFirst({ where: { id } });
  }
}
