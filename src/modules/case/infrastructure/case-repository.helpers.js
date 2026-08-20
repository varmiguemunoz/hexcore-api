import { unwrapPrismaClient } from '../../../shared/infrastructure/database/prisma/prisma-transaction-context.js';

const toNumberIfDecimal = (value) => {
  if (value == null) return value;
  if (typeof value === 'object' && typeof value.toNumber === 'function') return value.toNumber();
  return value;
};

const normalizeValue = (value) => {
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value instanceof Date) return value;
  if (value && typeof value === 'object') {
    if (typeof value.toNumber === 'function') return value.toNumber();
    return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, normalizeValue(nested)]));
  }
  return value;
};

export const normalizeRecord = (record) => (record ? normalizeValue(record) : record);
export const normalizeRecords = (records = []) => records.map(normalizeRecord);

const indexBy = (records, key) => {
  const map = new Map();
  for (const record of records) {
    if (record?.[key] != null) map.set(record[key], record);
  }
  return map;
};

const groupBy = (records, key) => {
  const map = new Map();
  for (const record of records) {
    const bucketKey = record?.[key];
    if (bucketKey == null) continue;
    const bucket = map.get(bucketKey) ?? [];
    bucket.push(record);
    map.set(bucketKey, bucket);
  }
  return map;
};

export const getPrismaClient = (prisma, transaction) => unwrapPrismaClient(transaction) ?? prisma;

export async function hydrateCases(
  prisma,
  cases,
  {
    includePatient = false,
    includeAssignedUser = false,
    includeOriginalLead = false,
    includeTreatments = false,
    includeOrganization = false,
    includeReferralContact = false,
    includeStatus = false
  } = {}
) {
  const hydratedCases = normalizeRecords(cases).map((record) => ({ ...record }));
  if (hydratedCases.length === 0) return hydratedCases;

  if (includePatient) {
    const patientIds = [...new Set(hydratedCases.map((item) => item.patientId).filter(Boolean))];
    const patients = normalizeRecords(await prisma.patient.findMany({ where: { id: { in: patientIds } } }));
    const patientById = indexBy(patients, 'id');
    hydratedCases.forEach((item) => {
      item.patient = patientById.get(item.patientId) ?? null;
    });
  }

  if (includeAssignedUser) {
    const userIds = [...new Set(hydratedCases.map((item) => item.assignedToId).filter(Boolean))];
    const users = normalizeRecords(
      await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, firstName: true, lastName: true, email: true }
      })
    );
    const userById = indexBy(users, 'id');
    hydratedCases.forEach((item) => {
      item.assignedUser = userById.get(item.assignedToId) ?? null;
    });
  }

  if (includeOriginalLead) {
    const leadIds = [...new Set(hydratedCases.map((item) => item.originalLeadId).filter(Boolean))];
    const leads = normalizeRecords(await prisma.lead.findMany({ where: { id: { in: leadIds } } }));
    const leadById = indexBy(leads, 'id');
    hydratedCases.forEach((item) => {
      item.originalLead = leadById.get(item.originalLeadId) ?? null;
    });
  }

  if (includeTreatments) {
    const caseIds = hydratedCases.map((item) => item.id);
    const treatments = normalizeRecords(
      await prisma.caseTreatment.findMany({
        where: { caseId: { in: caseIds } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: {
          diagnoses: true,
          treatmentProvider: {
            select: { id: true, providerName: true, locationName: true }
          }
        }
      })
    );
    const treatmentsByCaseId = groupBy(treatments, 'caseId');
    hydratedCases.forEach((item) => {
      item.treatments = treatmentsByCaseId.get(item.id) ?? [];
    });
  }

  if (includeOrganization) {
    const organizationIds = [...new Set(hydratedCases.map((item) => item.organizationId).filter(Boolean))];
    const organizations = normalizeRecords(
      await prisma.organization.findMany({ where: { id: { in: organizationIds } } })
    );
    const organizationById = indexBy(organizations, 'id');
    hydratedCases.forEach((item) => {
      item.organization = organizationById.get(item.organizationId) ?? null;
    });
  }

  if (includeStatus) {
    const statusIds = [...new Set(hydratedCases.map((item) => item.statusId).filter(Boolean))];
    if (statusIds.length > 0) {
      const statuses = normalizeRecords(
        await prisma.caseStatus.findMany({
          where: { id: { in: statusIds } },
          select: { id: true, code: true, name: true, color: true }
        })
      );
      const statusById = indexBy(statuses, 'id');
      hydratedCases.forEach((item) => {
        item.status = statusById.get(item.statusId) ?? null;
      });
    }
  }

  if (includeReferralContact) {
    const partnerIds = [
      ...new Set(
        [
          ...hydratedCases.map((item) => item.referralPartnerId),
          ...hydratedCases.map((item) => item.referredOutPartnerId)
        ].filter(Boolean)
      )
    ];

    if (partnerIds.length > 0) {
      const partners = normalizeRecords(await prisma.partner.findMany({ where: { id: { in: partnerIds } } }));
      const partnerById = indexBy(partners, 'id');
      hydratedCases.forEach((item) => {
        item.referralPartner = partnerById.get(item.referralPartnerId) ?? null;
        item.referredOutPartner = partnerById.get(item.referredOutPartnerId) ?? null;
        // Backward compatibility
        item.referralContact = item.referralPartner;
      });
    }
  }

  return hydratedCases;
}
