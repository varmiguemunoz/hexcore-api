import { getPrismaClient } from './case-repository.helpers.js';
import { treatmentProviderRelation, treatmentProviderRelationForCreate } from './case-treatment.helpers.js';

const toTreatmentPayload = ({ treatment, caseId, organizationId, patientId, actorId, forCreate = false }) => {
  return {
    case: { connect: { id: caseId } },
    organization: { connect: { id: organizationId } },
    patient: { connect: { id: patientId } },
    treatmentType: treatment.treatmentType || 'Unknown',
    treatmentStartDate: (() => {
      const raw = treatment.treatmentStartDate;
      if (!raw) return new Date();
      if (raw instanceof Date) return raw;
      const s = String(raw);
      return new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? s + 'T00:00:00.000Z' : s);
    })(),
    isStillTreating: treatment.isStillTreating ?? 'Unknown',
    receivedBilling: treatment.receivedBilling ?? 'Unknown',
    haveAllRecords: treatment.haveAllRecords ?? 'Unknown',
    totalBill: parseFloat(treatment.totalBill) || 0,
    totalBalance: parseFloat(treatment.totalBalance) || 0,
    attachment: Array.isArray(treatment.attachment)
      ? treatment.attachment
      : treatment.attachment
        ? [treatment.attachment]
        : null,
    ...(forCreate ? treatmentProviderRelationForCreate(treatment) : treatmentProviderRelation(treatment)),
    updatedBy: actorId
  };
};

const createDiagnoses = async (prisma, { caseTreatmentId, organizationId, diagnoses }) => {
  if (!Array.isArray(diagnoses) || diagnoses.length === 0) return;

  await prisma.caseTreatmentDiagnosis.createMany({
    data: diagnoses.map((dx) => ({
      caseTreatmentId,
      organizationId,
      dxDate: dx.date ? new Date(dx.date) : null,
      dxCode: dx.code ?? null,
      dxDescription: dx.description ?? null
    }))
  });
};

export class CaseTreatmentRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async bulkCreateTreatments({ treatments, caseId, organizationId, patientId, createdBy, transaction }) {
    const prisma = getPrismaClient(this._prisma, transaction);

    for (const treatment of treatments) {
      const created = await prisma.caseTreatment.create({
        data: {
          ...toTreatmentPayload({
            treatment,
            caseId,
            organizationId,
            patientId,
            actorId: createdBy,
            forCreate: true
          }),
          createdBy,
          updatedBy: null
        }
      });

      await createDiagnoses(prisma, {
        caseTreatmentId: created.id,
        organizationId,
        diagnoses: treatment.diagnoses
      });
    }
  }

  async upsertTreatments({ treatments, caseId, organizationId, patientId, updatedBy, transaction }) {
    const prisma = getPrismaClient(this._prisma, transaction);

    for (const treatment of treatments) {
      const existing = treatment.id
        ? await prisma.caseTreatment.findFirst({
            where: { id: treatment.id, caseId }
          })
        : await prisma.caseTreatment.findFirst({
            where: { caseId, treatmentType: treatment.treatmentType }
          });

      if (existing) {
        const data = toTreatmentPayload({
          treatment,
          caseId,
          organizationId,
          patientId,
          actorId: updatedBy
        });
        await prisma.caseTreatment.update({
          where: { id: existing.id },
          data
        });

        await prisma.caseTreatmentDiagnosis.deleteMany({
          where: { caseTreatmentId: existing.id }
        });
        await createDiagnoses(prisma, {
          caseTreatmentId: existing.id,
          organizationId,
          diagnoses: treatment.diagnoses
        });
      } else {
        const data = toTreatmentPayload({
          treatment,
          caseId,
          organizationId,
          patientId,
          actorId: updatedBy,
          forCreate: true
        });
        const created = await prisma.caseTreatment.create({
          data: { ...data, createdBy: updatedBy }
        });

        await createDiagnoses(prisma, {
          caseTreatmentId: created.id,
          organizationId,
          diagnoses: treatment.diagnoses
        });
      }
    }
  }

  async deleteCaseTreatmentsByCaseId({ organizationId, caseId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const result = await prisma.caseTreatment.deleteMany({
      where: { organizationId, caseId }
    });
    return result.count;
  }

  async nullifyAppointmentsCaseReference({ organizationId, caseId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const result = await prisma.appointment.updateMany({
      where: { organizationId, caseId },
      data: { caseId: null }
    });
    return [result.count];
  }
}
