import { CaseNotFoundError } from '../../domain/case.errors.js';
import { CaseEvents } from '../../domain/case.events.js';
import { clinicDisplayName } from '../../infrastructure/case-treatment.helpers.js';

function toNumberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isNaN(num) ? null : num;
}

export class UpdateCaseTreatmentCommand {
  constructor({ caseRepo, caseRepository, caseActivityRepo, caseTreatmentRepo, unitOfWork, eventBus }) {
    this._caseRepository = caseRepository || caseRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._caseTreatmentRepo = caseTreatmentRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ caseId, organizationId, updatedBy, treatmentProviders }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const caseToUpdate = await this._caseRepository.findCaseById({ caseId, organizationId }, { transaction });
      if (!caseToUpdate) throw new CaseNotFoundError();

      if (Array.isArray(treatmentProviders) && treatmentProviders.length > 0) {
        await this._caseTreatmentRepo.upsertTreatments({
          treatments: treatmentProviders,
          caseId,
          organizationId,
          patientId: caseToUpdate.patientId,
          updatedBy,
          transaction
        });
      }

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'case_treatment_updated',
          description: `Treatment section of case ${caseToUpdate.caseNumber} was updated`,
          entityType: 'case',
          entityId: caseId,
          userId: updatedBy
        },
        { transaction }
      );

      if (this._eventBus) {
        __eventsToPublish.push(CaseEvents.caseUpdated(caseId, organizationId, ['treatmentProviders']));
      }

      const updatedCase = await this._caseRepository.findCaseHierarchyById(caseId, organizationId, { transaction });
      const treatments = Array.isArray(updatedCase?.treatments) ? updatedCase.treatments : [];
      const treatmentTotalBill = treatments.reduce((acc, t) => acc + (toNumberOrNull(t.totalBill) || 0), 0);
      const treatmentTotalBalance = treatments.reduce((acc, t) => acc + (toNumberOrNull(t.totalBalance) || 0), 0);

      return {
        treatmentInformation: {
          id: updatedCase?.id ?? null,
          providers: treatments.map((t) => ({
            id: t.id,
            treatmentProviderId: t.treatmentProviderId || null,
            treatmentProvider: clinicDisplayName(t.treatmentProvider),
            treatmentType: t.treatmentType,
            treatmentStartDate: t.treatmentStartDate,
            isStillTreating: t.isStillTreating,
            haveAllRecords: t.haveAllRecords,
            receivedBilling: t.receivedBilling,
            totalBill: toNumberOrNull(t.totalBill),
            totalBalance: toNumberOrNull(t.totalBalance),
            attachment: t.attachment ?? []
          })),
          summary: {
            providersCount: treatments.length,
            totalBill: treatmentTotalBill,
            totalBalance: treatmentTotalBalance
          }
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
