import { getPrismaClient, hydrateCases, normalizeRecord, normalizeRecords } from './case-repository.helpers.js';

// Status codes that represent archived/closed cases
const ARCHIVED_STATUS_CODES = ['archived', 'closed_archived'];

const SORTABLE_FIELDS = new Set(['createdAt', 'updatedAt', 'caseNumber', 'status', 'assignedToId']);

const textContains = (value) => ({
  contains: String(value).trim(),
  mode: 'insensitive'
});

// CaseStatus is now global — organizationId removed from all status lookups
async function resolveStatusIds(prisma, { codes }) {
  if (!codes || codes.length === 0) return [];
  const records = await prisma.caseStatus.findMany({
    where: { code: { in: codes } },
    select: { id: true }
  });
  return records.map((r) => r.id);
}

export class CaseRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findCases({
    organizationId,
    page,
    limit,
    search,
    status,
    priority,
    assignedTo,
    showArchived,
    sortBy,
    sortOrder
  }) {
    const where = { organizationId };

    if (!showArchived) {
      const archivedStatusIds = await resolveStatusIds(this._prisma, {
        codes: ARCHIVED_STATUS_CODES
      });
      if (archivedStatusIds.length > 0) {
        where.statusId = { notIn: archivedStatusIds };
      }
    }

    if (status && status !== 'all') {
      const [resolvedStatus] = await resolveStatusIds(this._prisma, {
        codes: [status]
      });
      if (resolvedStatus) where.statusId = resolvedStatus;
    }

    const parsedAssignedTo = Number(assignedTo);
    if (Number.isInteger(parsedAssignedTo) && parsedAssignedTo > 0) {
      where.assignedToId = parsedAssignedTo;
    }

    if (priority && priority !== 'all') {
      where.priority = priority;
    }

    if (search) {
      // `active` removed — Patient uses `deletedAt` for soft delete
      const patients = await this._prisma.patient.findMany({
        where: {
          organizationId,
          OR: [
            { firstName: textContains(search) },
            { middleName: textContains(search) },
            { lastName: textContains(search) },
            { email: textContains(search) },
            { phone: textContains(search) }
          ]
        },
        select: { id: true }
      });

      const matchingPatientIds = patients.map((patient) => patient.id);
      where.OR = [
        { caseNumber: textContains(search) },
        ...(matchingPatientIds.length > 0 ? [{ patientId: { in: matchingPatientIds } }] : [])
      ];
    }

    const orderByField = SORTABLE_FIELDS.has(sortBy) ? sortBy : 'createdAt';
    const orderByDirection = String(sortOrder || 'DESC').toUpperCase() === 'ASC' ? 'asc' : 'desc';
    const skip = (page - 1) * limit;

    const [count, rows] = await Promise.all([
      this._prisma.case.count({ where }),
      this._prisma.case.findMany({
        where,
        orderBy: { [orderByField]: orderByDirection },
        take: limit,
        skip
      })
    ]);

    const hydratedRows = await hydrateCases(this._prisma, rows, {
      includePatient: true,
      includeAssignedUser: true,
      includeOriginalLead: true,
      includeTreatments: true,
      includeStatus: true
    });

    return { count, rows: hydratedRows };
  }

  async findCaseFilesByCaseId({ organizationId, caseId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);

    const files = normalizeRecords(
      await prisma.caseFile.findMany({
        where: {
          organizationId,
          caseId
        },
        select: {
          id: true,
          documentName: true,
          originalFilename: true,
          mimeType: true,
          s3Key: true,
          fileSizeBytes: true,
          createdAt: true,
          uploadedBy: true,
          categoryId: true,
          category: {
            select: {
              code: true,
              name: true
            }
          },
          uploadedByUser: {
            select: {
              firstName: true,
              lastName: true
            }
          }
        },
        orderBy: { createdAt: 'asc' }
      })
    );

    const userIds = [...new Set(files.map((file) => file.uploadedBy).filter(Boolean))];
    const users = normalizeRecords(
      await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, firstName: true, lastName: true }
      })
    );
    const userById = new Map(users.map((user) => [user.id, user]));

    return files.map((file) => ({
      ...file,
      uploadedByUser: userById.get(file.uploadedBy) ?? null
    }));
  }

  async findCaseHierarchyById(caseId, organizationId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);

    const caseRecord = await prisma.case.findFirst({
      where: { id: caseId, organizationId },
      include: { status: true }
    });
    if (!caseRecord) return null;

    const [hydratedCase] = await hydrateCases(prisma, [caseRecord], {
      includePatient: true,
      includeAssignedUser: true,
      includeOriginalLead: true,
      includeTreatments: true,
      includeOrganization: true,
      includeReferralContact: true
    });

    return hydratedCase ?? null;
  }

  async findCaseById({ caseId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.case.findFirst({
        where: { id: caseId, organizationId }
      })
    );
  }

  async findCaseWithDetails({ caseId, organizationId }) {
    const caseRecord = await this._prisma.case.findFirst({
      where: { id: caseId, organizationId }
    });
    if (!caseRecord) return null;

    const [hydratedCase] = await hydrateCases(this._prisma, [caseRecord], {
      includePatient: true,
      includeAssignedUser: true,
      includeOriginalLead: true,
      includeMedicalProvider: true
    });

    return hydratedCase ?? null;
  }

  async findCaseWithPatient({ caseId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const caseRecord = await prisma.case.findFirst({
      where: { id: caseId, organizationId }
    });
    if (!caseRecord) return null;

    const [hydratedCase] = await hydrateCases(prisma, [caseRecord], {
      includePatient: true
    });

    return hydratedCase ?? null;
  }

  async findActiveNonArchivedCaseDuplicateByContact({ organizationId, email, phone }, options = {}) {
    if (!email && !phone) return null;

    const prisma = getPrismaClient(this._prisma, options.transaction);

    const matchingPatients = await prisma.patient.findMany({
      where: {
        organizationId,
        OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])]
      },
      select: { id: true }
    });

    if (matchingPatients.length === 0) return null;

    const archivedStatusIds = await resolveStatusIds(prisma, {
      organizationId,
      codes: ARCHIVED_STATUS_CODES
    });

    return normalizeRecord(
      await prisma.case.findFirst({
        where: {
          organizationId,
          ...(archivedStatusIds.length > 0 ? { statusId: { notIn: archivedStatusIds } } : {}),
          patientId: { in: matchingPatients.map((patient) => patient.id) }
        }
      })
    );
  }

  async createCase(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(await prisma.case.create({ data }));
  }

  async deleteCaseById({ caseId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const result = await prisma.case.deleteMany({
      where: { id: caseId, organizationId }
    });
    return result.count;
  }

  async updateCase(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const result = await prisma.case.updateMany({
      where: options.where,
      data
    });
    return result.count;
  }

  async findCaseFinancial({ caseId, organizationId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecord(
      await prisma.case.findFirst({
        where: { id: caseId, organizationId }
      })
    );
  }

  async updateCaseFinancial(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const result = await prisma.case.updateMany({
      where: options.where,
      data
    });
    return result.count;
  }

  // ── CaseStatus helpers ────────────────────────────────────────────────────

  async findCaseStatusByCode(code) {
    // CaseStatus is now global — organizationId removed
    return this._prisma.caseStatus.findFirst({ where: { code } });
  }

  async findCaseStatusById(id) {
    return this._prisma.caseStatus.findFirst({ where: { id } });
  }
}
