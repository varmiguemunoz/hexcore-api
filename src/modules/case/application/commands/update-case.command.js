import { CaseNotFoundError } from '../../domain/case.errors.js';
import { CaseEvents } from '../../domain/case.events.js';
import { Patient } from '../../domain/entities/patient.entity.js';
import { Case } from '../../domain/entities/case.entity.js';

const PATIENT_FIELDS = [
  'firstName',
  'middleName',
  'lastName',
  'email',
  'gender',
  'state',
  'city',
  'zipCode',
  'address',
  'phone',
  'dateOfBirth',
  'preferredLanguage',
  'preferredContact',
  'maritalStatus',
  'last4DigitsOfSSN',
  'emergencyContactName',
  'emergencyContactPhone',
  'emergencyContactRelation'
];

const CASE_FIELDS = [
  'caseDescription',
  'caseType',
  'incidentType',
  'incidentDate',
  'incidentDescription',
  'incidentLocation',
  'priority',
  'majorOrMinorInjury',
  'typeOfInjury',
  'leadSource',
  'lawFirmName',
  'referralAttribution',
  'originalLeadId',
  'assignedToId',
  'referralSourceId',
  'referralPartnerId',
  'referredOut',
  'referredOutPartnerId',
  'referredOutStatus',
  'firstMedicalVisit',
  'totalNumberOfVisits',
  'lastMedicalVisit',
  'legalNotes',
  'totalAmountBilled',
  'amountAgreed',
  'amountPaid',
  'outstandingBalance',
  'settlementDate',
  'lienLopType',
  'lienStatus',
  'expectedSettlement',
  'paymentStatus',
  'expectedPayment',
  'paymentReceived',
  'paymentDate',
  'paymentNotes',
  'attorneyContact',
  'referralStatus',
  'referralAgreement',
  'notes',
  'updatedBy'
];

const NUMERIC_FIELDS = ['totalNumberOfVisits'];
const DECIMAL_FIELDS = [
  'totalAmountBilled',
  'amountAgreed',
  'amountPaid',
  'outstandingBalance',
  'expectedSettlement',
  'expectedPayment',
  'paymentReceived'
];
const TEXT_FIELDS = ['caseDescription', 'notes', 'legalNotes', 'paymentNotes'];

export class UpdateCaseCommand {
  constructor({
    caseRepo,
    caseWriteSupportRepo,
    caseActivityRepo,
    caseTreatmentRepo,
    caseFileRepo,
    unitOfWork,
    eventBus,
    caseReferenceValidationService
  }) {
    this._caseRepo = caseRepo;
    this._caseWriteSupportRepo = caseWriteSupportRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._caseTreatmentRepo = caseTreatmentRepo;
    this._caseFileRepo = caseFileRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
    this._caseReferenceValidationService = caseReferenceValidationService;
  }

  async execute({ caseId, organizationId, updatedBy, treatmentProviders, attachments, ...fields }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      if (attachments !== undefined) {
        await this._caseFileRepo.syncCaseFiles(
          {
            organizationId,
            caseId,
            attachments,
            userId: updatedBy
          },
          { transaction }
        );
      }

      const normalized = Patient.normalizeContactInfo(Patient.normalizeName(Case.normalizeFieldAliases(fields)));

      const caseItem = await this._caseRepo.findCaseById({ caseId, organizationId }, { transaction });
      if (!caseItem) throw new CaseNotFoundError();

      // Patient
      const patientData = Case.mapFieldsForUpdate(normalized, PATIENT_FIELDS);
      if (patientData.dateOfBirth) patientData.dateOfBirth = new Date(patientData.dateOfBirth);

      if (Object.keys(patientData).length > 0) {
        await this._caseWriteSupportRepo.updatePatient(patientData, {
          where: { id: caseItem.patientId, organizationId },
          transaction
        });
      }

      // Case
      let caseData = Case.mapFieldsForUpdate(normalized, CASE_FIELDS);
      caseData = Case.sanitizeTextFields(caseData, TEXT_FIELDS);
      caseData = Case.normalizeNumericFields(caseData, NUMERIC_FIELDS);
      caseData = Case.normalizeDecimalFields(caseData, DECIMAL_FIELDS);
      caseData = Case.normalizeArrayFields(caseData, ['typeOfInjury']);
      for (const f of ['incidentDate', 'firstMedicalVisit', 'lastMedicalVisit', 'settlementDate', 'paymentDate']) {
        if (caseData[f]) caseData[f] = new Date(caseData[f]);
      }

      if (caseData.originalLeadId != null) {
        caseData.originalLeadId = await this._caseWriteSupportRepo.resolveLeadId(
          organizationId,
          caseData.originalLeadId,
          { transaction }
        );
      }

      if (this._caseReferenceValidationService && Object.prototype.hasOwnProperty.call(caseData, 'assignedToId')) {
        const resolved = await this._caseReferenceValidationService.validateReferences({
          organizationId,
          assignedToId: caseData.assignedToId,
          transaction
        });
        caseData.assignedToId = resolved.assignedToId;
      }

      caseData.updatedBy = updatedBy;

      if (Object.keys(caseData).length > 0) {
        await this._caseRepo.updateCase(caseData, { where: { id: caseId, organizationId }, transaction });
      }

      if (Array.isArray(treatmentProviders) && treatmentProviders.length > 0) {
        await this._caseTreatmentRepo.upsertTreatments({
          treatments: treatmentProviders,
          caseId,
          organizationId,
          patientId: caseItem.patientId,
          updatedBy,
          transaction
        });
      }

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'case_updated',
          description: `Case ${caseItem.caseNumber} was updated`,
          entityType: 'case',
          entityId: caseId,
          userId: updatedBy,
          metadata: { updatedFields: Object.keys(caseData) }
        },
        { transaction }
      );

      const updatedCase = await this._caseRepo.findCaseHierarchyById(caseId, organizationId, { transaction });
      __eventsToPublish.push(CaseEvents.caseUpdated(caseId, organizationId, Object.keys(caseData)));

      return { case: updatedCase };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
