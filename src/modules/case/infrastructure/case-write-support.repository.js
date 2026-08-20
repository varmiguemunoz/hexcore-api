import { getPrismaClient, normalizeRecord } from './case-repository.helpers.js';
import { generateCaseNumber as _generateCaseNumber } from '../../../shared/infrastructure/database/generate-case-number.js';

export class CaseWriteSupportRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findOrCreatePatient({ organizationId, email, patientData, transaction }) {
    const prisma = getPrismaClient(this._prisma, transaction);

    if (email) {
      const existingPatient = await prisma.patient.findFirst({
        where: { organizationId, email, active: true }
      });

      if (existingPatient) return { record: normalizeRecord(existingPatient), isNew: false };
    }

    return {
      record: normalizeRecord(
        await prisma.patient.create({
          data: { organizationId, ...patientData }
        })
      ),
      isNew: true
    };
  }

  async updatePatient(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const result = await prisma.patient.updateMany({
      where: options.where,
      data
    });

    return result.count;
  }

  async resolveLeadId(organizationId, originalLeadId, options = {}) {
    const id = originalLeadId != null ? Number(originalLeadId) : null;
    if (id === 0 || !Number.isInteger(id) || id < 1) return null;

    const prisma = getPrismaClient(this._prisma, options.transaction);
    const lead = await prisma.lead.findFirst({
      where: { id, organizationId },
      select: { id: true }
    });

    return lead ? lead.id : null;
  }

  async updateLeadReferredOutContactId(originalLeadId, referredOutContactId, organizationId, options = {}) {
    void originalLeadId;
    void referredOutContactId;
    void organizationId;
    void options;
  }

  async generateCaseNumber(organizationId) {
    return _generateCaseNumber(this._prisma, organizationId);
  }

  async updateCase(existingCase, updatePayload, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    return normalizeRecord(
      await prisma.case.update({
        where: { id: existingCase.id },
        data: updatePayload
      })
    );
  }

  async findCaseForUpsert({ organizationId, caseNumber, leadId, incidentDate }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);

    if (caseNumber) {
      return normalizeRecord(
        await prisma.case.findUnique({
          where: { organizationId_caseNumber: { organizationId, caseNumber } }
        })
      );
    }

    if (leadId && incidentDate) {
      return normalizeRecord(
        await prisma.case.findFirst({
          where: {
            organizationId,
            originalLeadId: leadId,
            incidentDate: new Date(incidentDate)
          }
        })
      );
    }

    return null;
  }
}
