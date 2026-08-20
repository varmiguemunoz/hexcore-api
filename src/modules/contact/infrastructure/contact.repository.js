import { getPrismaClient } from './contact-repository.helpers.js';

const SORTABLE_FIELDS = new Set([
  'createdAt',
  'updatedAt',
  'firstName',
  'lastName',
  'companyName',
  'email',
  'lastActivity'
]);

export class ContactRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  // ── Contact CRUD ────────────────────────────────────────────────────────

  async findContacts({ organizationId, page, limit, search, type, companyType, source, sortBy, sortOrder }) {
    const where = { organizationId, active: true };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } },
        { contactPersonName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } }
      ];
    }
    if (type && type !== 'all') where.type = type;
    if (companyType && companyType !== 'all') where.companyType = companyType;
    if (source && source !== 'all') where.createdFrom = source;

    const orderField = SORTABLE_FIELDS.has(sortBy) ? sortBy : 'createdAt';
    const orderDirection = String(sortOrder || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';

    const [count, rows] = await Promise.all([
      this._prisma.contact.count({ where }),
      this._prisma.contact.findMany({
        where,
        orderBy: { [orderField]: orderDirection },
        take: limit,
        skip: (page - 1) * limit
      })
    ]);

    return { count, rows };
  }

  async findActiveContact({ contactId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.contact.findFirst({
      where: { id: contactId, organizationId, active: true }
    });
  }

  async findPersonalDuplicate({ organizationId, email, phone }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.contact.findFirst({
      where: {
        organizationId,
        type: 'personal',
        active: true,
        OR: [{ email }, { phone }]
      }
    });
  }

  async findBusinessDuplicate({ organizationId, companyName, email }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.contact.findFirst({
      where: {
        organizationId,
        type: 'business',
        active: true,
        OR: [{ companyName }, { email }]
      }
    });
  }

  async createContact(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.contact.create({ data });
  }

  async updateContact(fields, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.contact.updateMany({ where: options.where, data: fields });
  }

  // ── Activity ────────────────────────────────────────────────────────────

  async findInteractions({ contactId, organizationId }) {
    return this._prisma.activity.findMany({
      where: { organizationId, entityType: 'contact', entityId: contactId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } }
      },
      orderBy: { occurredAt: 'desc' },
      take: 20
    });
  }

  async createActivity(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.activity.create({ data });
  }

  // ── Search ──────────────────────────────────────────────────────────────

  async searchContacts({ organizationId, email, phone, name, type, limit }) {
    const where = { organizationId, active: true };
    if (type) where.type = type;

    const orClauses = [];
    if (email) orClauses.push({ email });
    if (phone) orClauses.push({ phone });
    if (name) {
      orClauses.push(
        { firstName: { contains: name, mode: 'insensitive' } },
        { lastName: { contains: name, mode: 'insensitive' } },
        { companyName: { contains: name, mode: 'insensitive' } },
        { contactPersonName: { contains: name, mode: 'insensitive' } }
      );
    }
    if (orClauses.length) where.OR = orClauses;

    const contacts = await this._prisma.contact.findMany({
      where,
      take: limit,
      orderBy: { createdAt: 'desc' }
    });

    // ── Enrich with patient dateOfBirth + gender ─────────────────────────
    const leadContacts = contacts.filter(c => c.createdFrom === 'lead' && c.sourceId);
    const caseContacts = contacts.filter(c => c.createdFrom === 'case' && c.sourceId);

    if (leadContacts.length === 0 && caseContacts.length === 0) return contacts;

    // Build contactId → patientId map
    const contactPatientMap = new Map();

    for (const c of leadContacts) {
      contactPatientMap.set(c.id, c.sourceId); // sourceId IS the patient.id
    }

    if (caseContacts.length > 0) {
      const caseIds = [...new Set(caseContacts.map(c => c.sourceId))];
      const cases = await this._prisma.case.findMany({
        where: { id: { in: caseIds } },
        select: { id: true, patientId: true }
      });
      const casePatientIdMap = new Map(cases.map(c => [c.id, c.patientId]));
      for (const c of caseContacts) {
        const patientId = casePatientIdMap.get(c.sourceId);
        if (patientId) contactPatientMap.set(c.id, patientId);
      }
    }

    // Batch-fetch patient data
    const allPatientIds = [...new Set(contactPatientMap.values())];
    const patients = await this._prisma.patient.findMany({
      where: { id: { in: allPatientIds } },
      select: { id: true, dateOfBirth: true, gender: true, address: true, city: true, state: true, zipCode: true }
    });
    const patientDataMap = new Map(patients.map(p => [p.id, p]));

    // Merge patient fields into contacts — patient data wins for any null contact field
    return contacts.map(c => {
      const patientId = contactPatientMap.get(c.id);
      if (!patientId) return c;
      const patient = patientDataMap.get(patientId);
      if (!patient) return c;
      return {
        ...c,
        dateOfBirth: c.dateOfBirth ?? patient.dateOfBirth,
        gender:      patient.gender  ?? c.gender  ?? null,
        address:     c.address       ?? patient.address  ?? null,
        city:        c.city          ?? patient.city     ?? null,
        state:       c.state         ?? patient.state    ?? null,
        zipCode:     c.zipCode       ?? patient.zipCode  ?? null
      };
    });
  }

  // ── Attorneys ───────────────────────────────────────────────────────────

  async findAttorneys({ organizationId, limit, search, sortBy, sortOrder }) {
    const where = {
      organizationId,
      type: 'business',
      companyType: { in: ['Attorney', 'Law Firm'] },
      active: true
    };
    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { contactPersonName: { contains: search, mode: 'insensitive' } }
      ];
    }

    const orderField = SORTABLE_FIELDS.has(sortBy) ? sortBy : 'contactPersonName';
    const orderDirection = String(sortOrder || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';

    return this._prisma.contact.findMany({
      where,
      orderBy: { [orderField]: orderDirection },
      take: parseInt(limit)
    });
  }
}
