import { getPrismaClient } from './lead-repository.helpers.js';
import { generateCaseNumber as _generateCaseNumber } from '../../../shared/infrastructure/database/generate-case-number.js';

export class LeadCaseSupportRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async countCasesInYear(organizationId, year) {
    return this._prisma.case.count({
      where: {
        organizationId,
        createdAt: { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1) }
      }
    });
  }

  async findCaseByNumber(caseNumber, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.case.findFirst({ where: { caseNumber, organizationId }, select: { id: true } });
  }

  async findCaseStatusByCode(code, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.caseStatus.findFirst({ where: { code } });
  }

  async createCase(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);

    const VALID_CASE_FIELDS = new Set([
      'organizationId',
      'caseNumber',
      'patientId',
      'originalLeadId',
      'statusId',
      'caseDescription',
      'caseType',
      'incidentType',
      'priority',
      'incidentDate',
      'incidentDescription',
      'incidentLocation',
      'convertedFromLeadAt',
      'assignedToId',
      'leadSource',
      'referralAttribution',
      'referralSourceId',
      'referralPartnerId',
      'referredOut',
      'referredOutPartnerId',
      'referredOutStatus',
      'referredOutAt',
      'totalAmountBilled',
      'amountAgreed',
      'amountPaid',
      'outstandingBalance',
      'settlementDate',
      'totalNumberOfVisits',
      'firstMedicalVisit',
      'lastMedicalVisit',
      'lienLopType',
      'lienStatus',
      'legalNotes',
      'notes',
      'createdBy',
      'updatedBy'
    ]);

    const safeData = Object.fromEntries(Object.entries(data).filter(([key]) => VALID_CASE_FIELDS.has(key)));

    return prisma.case.create({ data: safeData });
  }

  async generateCaseNumber(organizationId) {
    return _generateCaseNumber(this._prisma, organizationId);
  }
}
