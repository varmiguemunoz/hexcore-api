import { CaseNotFoundError } from '../../domain/case.errors.js';
import { CaseEvents } from '../../domain/case.events.js';
import { Case } from '../../domain/entities/case.entity.js';
import { toIntOrNull, toTextOrNull } from '../../../../shared/utils/utils.js';

const DETAILS_FIELDS = [
  'caseDescription', // incoming alias: 'description'
  'caseType',
  'incidentDate',
  'incidentDescription',
  'incidentLocation',
  'incidentType',
  'priority',
  'majorOrMinorInjury',
  'leadSource',
  'lawFirmName',
  'firstMedicalVisit',
  'totalNumberOfVisits',
  'lastMedicalVisit',
  'referralSourceId',
  'referralPartnerId',
  'referredOutPartnerId',
  'referredOut',
  'typeOfInjury',
  'referralAttribution',
  'referralStatus',
  'referralAgreement',
  'notes',
  'assignedToId' // incoming alias: 'assignedTo'
];

export class UpdateCaseDetailsCommand {
  constructor({
    caseRepo,
    caseRepository,
    caseActivityRepo,
    caseFileRepo,
    unitOfWork,
    eventBus,
    caseReferenceValidationService
  }) {
    this._caseRepository = caseRepository || caseRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._caseFileRepo = caseFileRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
    this._caseReferenceValidationService = caseReferenceValidationService;
  }

  async execute({ caseId, organizationId, updatedBy, ...payload }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const caseToUpdate = await this._caseRepository.findCaseById({ caseId, organizationId }, { transaction });
      if (!caseToUpdate) throw new CaseNotFoundError();

      const normalized = Case.normalizeFieldAliases(Case.normalizeArrayFields(payload, ['typeOfInjury']));

      if (normalized.attachments && Array.isArray(normalized.attachments)) {
        await this._caseFileRepo.syncCaseFiles(
          {
            organizationId,
            caseId,
            attachments: normalized.attachments,
            userId: updatedBy
          },
          { transaction }
        );
      }

      const detailsData = {};

      DETAILS_FIELDS.forEach((field) => {
        if (normalized[field] !== undefined) detailsData[field] = normalized[field];
      });

      if (Object.prototype.hasOwnProperty.call(detailsData, 'assignedToId')) {
        if (detailsData.assignedToId === '' || detailsData.assignedToId === null) {
          detailsData.assignedToId = null;
        }
      }

      if (Object.prototype.hasOwnProperty.call(detailsData, 'totalNumberOfVisits')) {
        detailsData.totalNumberOfVisits = toIntOrNull(detailsData.totalNumberOfVisits);
      }

      if (this._caseReferenceValidationService && Object.prototype.hasOwnProperty.call(detailsData, 'assignedToId')) {
        const resolved = await this._caseReferenceValidationService.validateReferences({
          organizationId,
          assignedToId: detailsData.assignedToId,
          transaction
        });
        detailsData.assignedToId = resolved.assignedToId;
      }

      for (const f of ['incidentDate', 'firstMedicalVisit', 'lastMedicalVisit']) {
        if (detailsData[f]) detailsData[f] = new Date(detailsData[f]);
      }

      detailsData.updatedBy = updatedBy;
      const updatedFields = Object.keys(detailsData).filter((k) => k !== 'updatedBy');

      if (updatedFields.length > 0) {
        await this._caseRepository.updateCase(detailsData, {
          where: { id: caseId, organizationId },
          transaction
        });

        await this._caseActivityRepo.createActivity(
          {
            organizationId,
            action: 'case_details_updated',
            description: `Details section of case ${caseToUpdate.caseNumber} was updated`,
            entityType: 'case',
            entityId: caseId,
            userId: updatedBy,
            metadata: { updatedFields }
          },
          { transaction }
        );

        if (this._eventBus) {
          __eventsToPublish.push(CaseEvents.caseUpdated(caseId, organizationId, updatedFields));
        }
      }

      const updatedCase = await this._caseRepository.findCaseHierarchyById(caseId, organizationId, { transaction });

      return {
        detailsInformation: {
          id: updatedCase?.id ?? null,
          caseDescription: updatedCase?.caseDescription ?? null,
          caseType: updatedCase?.caseType ?? null,
          incidentDate: updatedCase?.incidentDate ?? null,
          incidentDescription: updatedCase?.incidentDescription ?? null,
          incidentLocation: updatedCase?.incidentLocation ?? null,
          incidentType: updatedCase?.incidentType ?? null,
          priority: updatedCase?.priority ?? null,
          majorOrMinorInjury: updatedCase?.majorOrMinorInjury ?? null,
          typeOfInjury: toTextOrNull(updatedCase?.typeOfInjury)
            ? toTextOrNull(updatedCase.typeOfInjury).split(', ').filter(Boolean)
            : [],
          leadSource: updatedCase?.leadSource ?? null,
          referralAttribution: updatedCase?.referralAttribution ?? null,
          lawFirmName: updatedCase?.lawFirmName ?? null,
          notes: updatedCase?.notes ?? null,
          firstMedicalVisit: updatedCase?.firstMedicalVisit ?? null,
          totalNumberOfVisits: updatedCase?.totalNumberOfVisits ?? null,
          lastMedicalVisit: updatedCase?.lastMedicalVisit ?? null,
          referralSourceId: updatedCase?.referralSourceId ?? null,
          referralPartnerId: updatedCase?.referralPartnerId ?? null,
          referralStatus: updatedCase?.referralStatus ?? null,
          referralAgreement: updatedCase?.referralAgreement ?? null,
          referredOut: updatedCase?.referredOut ?? false,
          assignedToId: updatedCase?.assignedToId ?? null,
          assignedUser: updatedCase?.assignedUser ?? null
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
