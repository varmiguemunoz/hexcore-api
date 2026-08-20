import { getPrismaClient } from './clinic-repository.helpers.js';
import { resolveMedicalPracticeAreaIds } from '../domain/resolve-medical-practice-area-ids.js';

const SORTABLE_FIELDS = new Set(['createdAt', 'updatedAt', 'locationName', 'providerName', 'email']);

export class ClinicRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  // ── Clinics ─────────────────────────────────────────────────────────────────

  async findClinics({ organizationId, page, limit, search, sortBy, sortOrder, status }) {
    const where = { organizationId };

    if (status === 'active' || status === true || status === 'true') {
      where.status = 'active';
    } else if (status === 'inactive' || status === false || status === 'false') {
      where.status = 'inactive';
    }

    if (search) {
      where.OR = [
        { locationName: { contains: search, mode: 'insensitive' } },
        { providerName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }

    const orderField = SORTABLE_FIELDS.has(sortBy) ? sortBy : 'createdAt';
    const orderDirection = String(sortOrder || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';

    const include = {
      medicalPracticeAreas: {
        include: { medicalPracticeArea: true },
        orderBy: { createdAt: 'asc' }
      }
    };

    const [count, rows] = await Promise.all([
      this._prisma.clinic.count({ where }),
      this._prisma.clinic.findMany({
        where,
        include,
        orderBy: { [orderField]: orderDirection },
        take: limit,
        skip: (page - 1) * limit
      })
    ]);

    return { count, rows };
  }

  async findClinicHierarchyById({ clinicId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.findFirst({
      where: { id: clinicId, organizationId },
      include: {
        medicalPracticeAreas: {
          include: { medicalPracticeArea: true },
          orderBy: { createdAt: 'asc' }
        }
      }
    });
  }

  async findClinicById({ clinicId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.findFirst({ where: { id: clinicId, organizationId } });
  }

  async findClinicByEmail({ email, organizationId }, options = {}) {
    if (!email) return null;
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.findFirst({
      where: {
        organizationId,

        email: { equals: String(email).trim().toLowerCase(), mode: 'insensitive' }
      }
    });
  }

  async findClinicByPhone({ phone, organizationId }, options = {}) {
    if (!phone) return null;
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.findFirst({
      where: { organizationId, phone: String(phone).trim() }
    });
  }

  async findPartnerByEmail({ email, organizationId }, options = {}) {
    if (!email) return null;
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.partner.findFirst({
      where: {
        organizationId,
        generalEmail: { equals: String(email).trim().toLowerCase(), mode: 'insensitive' }
      }
    });
  }

  async findPartnerByPhone({ phone, organizationId }, options = {}) {
    if (!phone) return null;
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.partner.findFirst({
      where: { organizationId, mainPhone: String(phone).trim() }
    });
  }

  async findClinicByEmailExcluding({ email, organizationId, excludeId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.findFirst({
      where: {
        organizationId,

        id: { not: excludeId },
        email: { equals: email, mode: 'insensitive' }
      }
    });
  }

  async findClinicByLocationAndName(organizationId, locationName, providerName, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.findFirst({
      where: {
        organizationId,

        locationName: { equals: locationName, mode: 'insensitive' },
        providerName: { equals: providerName, mode: 'insensitive' }
      }
    });
  }

  async findClinicByEmailIlike(organizationId, email, excludeId = null, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.findFirst({
      where: {
        organizationId,

        email: { equals: email, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {})
      }
    });
  }

  async findClinicProvider({ clinicId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.findFirst({
      where: { id: clinicId, organizationId },
      select: {
        id: true,
        organizationId: true,
        providerName: true,
        hours: true,
        phone: true,
        email: true,
        note: true,
        updatedBy: true,
        updatedAt: true
      }
    });
  }

  async createClinic(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.create({ data });
  }

  async updateClinic(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.updateMany({ where: { ...options.where }, data });
  }

  async updateClinicProvider(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.updateMany({ where: { ...options.where }, data });
  }

  async deleteClinic({ clinicId, organizationId, deletedBy }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.clinic.updateMany({
      where: { id: clinicId, organizationId },
      data: { deletedAt: new Date(), updatedBy: deletedBy ?? null }
    });
  }

  async replaceClinicMedicalPracticeAreas({ clinicId, organizationId, medicalPracticeAreaIds }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const normalizedIds = await resolveMedicalPracticeAreaIds(prisma, medicalPracticeAreaIds);

    await prisma.clinicMedicalPracticeArea.deleteMany({ where: { clinicId, organizationId } });

    if (normalizedIds.length === 0) return [];

    await prisma.clinicMedicalPracticeArea.createMany({
      data: normalizedIds.map((medicalPracticeAreaId) => ({
        clinicId,
        organizationId,
        medicalPracticeAreaId
      })),
      skipDuplicates: true
    });

    return prisma.clinicMedicalPracticeArea.findMany({
      where: { clinicId, organizationId },
      include: { medicalPracticeArea: true },
      orderBy: { createdAt: 'asc' }
    });
  }

  // ── Linked Contact ──────────────────────────────────────────────────────────

  async createLinkedContact(
    { organizationId, providerName, email, phone, address1, address2, city, state, zip, clinicId },
    options = {}
  ) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.contact.create({
      data: {
        organizationId,
        type: 'clinic',
        companyType: 'Clinic',
        firstName: providerName,
        lastName: '',
        email,
        phone,
        address: [address1, address2].filter(Boolean).join(' '),
        city,
        state,
        zipCode: zip,
        createdFrom: 'clinic',
        sourceId: clinicId
      }
    });
  }

  async updateLinkedContact({ clinicId, organizationId, fields, transaction }) {
    const prisma = getPrismaClient(this._prisma, transaction);

    const contact = await prisma.contact.findFirst({
      where: { sourceId: clinicId, type: 'clinic', organizationId, active: true }
    });

    if (!contact) return;

    await prisma.contact.update({
      where: { id: contact.id },
      data: {
        firstName: fields.providerName ?? contact.firstName,
        email: fields.email ?? contact.email,
        phone: fields.phone ?? contact.phone,
        address: [fields.address1 ?? contact.address, fields.address2].filter(Boolean).join(' '),
        city: fields.city ?? contact.city,
        state: fields.state ?? contact.state,
        zipCode: fields.zip ?? contact.zipCode
      }
    });
  }

  async deleteLinkedContact({ clinicId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.contact.updateMany({
      where: { organizationId, sourceId: clinicId, createdFrom: 'clinic', active: true },
      data: { active: false }
    });
  }

  // ── Activities ──────────────────────────────────────────────────────────────

  async createActivity(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.activity.create({ data });
  }
}
