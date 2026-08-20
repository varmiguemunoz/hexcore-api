import { CaseEvents } from '../../domain/case.events.js';
import { ActiveCaseDuplicateError } from '../../domain/case.errors.js';
import { Patient } from '../../domain/entities/patient.entity.js';
import { Case } from '../../domain/entities/case.entity.js';
import { isCaseNumberConflict } from '../../../../shared/errors/case-number-conflict.js';

const MAX_CASE_NUMBER_RETRIES = 3;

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
  'archivedAt',
  'archiveReason',
  'archiveNotes',
  'archivedBy',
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

export class CreateCaseCommand {
  constructor({
    caseRepo,
    caseWriteSupportRepo,
    caseActivityRepo,
    caseTreatmentRepo,
    unitOfWork,
    eventBus,
    caseReferenceValidationService,
    contactSyncService,
    logger
  }) {
    this._caseRepo = caseRepo;
    this._caseWriteSupportRepo = caseWriteSupportRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._caseTreatmentRepo = caseTreatmentRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
    this._caseReferenceValidationService = caseReferenceValidationService;
    this._contactSyncService = contactSyncService;
    this._logger = logger;
  }

  async execute({ organizationId, createdBy, treatmentProviders, ...fields }) {
    const normalized = Patient.normalizeContactInfo(Patient.normalizeName(Case.normalizeFieldAliases(fields)));
    const existingActiveCase = await this._caseRepo.findActiveNonArchivedCaseDuplicateByContact({
      organizationId,
      email: normalized.email,
      phone: normalized.phone
    });
    if (existingActiveCase) throw new ActiveCaseDuplicateError();

    for (let attempt = 0; attempt < MAX_CASE_NUMBER_RETRIES; attempt++) {
      const __eventsToPublish = [];
      try {
        const caseNumber = await this._caseWriteSupportRepo.generateCaseNumber(organizationId);
        const result = await this._unitOfWork.run(async (transaction) => {
          return this._executeInTransaction({
            organizationId,
            createdBy,
            treatmentProviders,
            normalized,
            transaction,
            __eventsToPublish,
            caseNumber
          });
        });
        for (const __event of __eventsToPublish) {
          await this._eventBus.publish(__event);
        }
        return result;
      } catch (err) {
        if (attempt < MAX_CASE_NUMBER_RETRIES - 1 && isCaseNumberConflict(err)) {
          this._logger?.warn('case number conflict on create, retrying', {
            organizationId,
            attempt,
            conflictTarget: err?.meta?.target
          });
          continue;
        }
        throw err;
      }
    }
  }

  async _executeInTransaction({
    organizationId,
    createdBy,
    treatmentProviders,
    normalized,
    transaction,
    __eventsToPublish,
    caseNumber
  }) {
    const existingActiveCase = await this._caseRepo.findActiveNonArchivedCaseDuplicateByContact(
      { organizationId, email: normalized.email, phone: normalized.phone },
      { transaction }
    );
    if (existingActiveCase) throw new ActiveCaseDuplicateError();

    let statusId = normalized.statusId;
    if (!statusId && normalized.status) {
      const resolvedStatus = await this._caseRepo.findCaseStatusByCode(normalized.status);
      if (resolvedStatus) statusId = resolvedStatus.id;
    }
    if (!statusId) {
      const defaultStatus = await this._caseRepo.findCaseStatusByCode('new_case');
      statusId = defaultStatus?.id;
    }

    const patientData = Case.mapFields(normalized, PATIENT_FIELDS);
    if (patientData.dateOfBirth) patientData.dateOfBirth = new Date(patientData.dateOfBirth);

    const patient = await this._caseWriteSupportRepo.findOrCreatePatient({
      organizationId,
      email: normalized.email,
      patientData,
      transaction
    });

    let caseData = Case.mapFields(normalized, CASE_FIELDS);
    if (!caseData.caseDescription) caseData.caseDescription = '';
    if (!caseData.incidentDate) caseData.incidentDate = new Date();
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

    if (this._caseReferenceValidationService) {
      const resolved = await this._caseReferenceValidationService.validateReferences({
        organizationId,
        assignedToId: caseData.assignedToId,
        transaction
      });
      if (resolved.assignedToId !== undefined) caseData.assignedToId = resolved.assignedToId;
    }

    const newCase = await this._caseRepo.createCase(
      {
        ...caseData,
        organizationId,
        caseNumber,
        patientId: patient.record?.id ?? patient.id,
        statusId,
        createdBy
      },
      { transaction }
    );

    if (this._contactSyncService) {
      await this._contactSyncService.syncPersonal(
        {
          organizationId,
          createdFrom: 'case',
          sourceId: newCase.id,
          firstName: normalized.firstName ?? null,
          lastName: normalized.lastName ?? null,
          email: normalized.email ?? null,
          phone: normalized.phone ?? null,
          address: normalized.address ?? null,
          city: normalized.city ?? null,
          state: normalized.state ?? null,
          zipCode: normalized.zipCode ?? null
        },
        { transaction }
      );
    }

    if (Array.isArray(treatmentProviders) && treatmentProviders.length > 0) {
      await this._caseTreatmentRepo.bulkCreateTreatments({
        treatments: treatmentProviders,
        caseId: newCase.id,
        organizationId,
        patientId: newCase.patientId,
        createdBy,
        transaction
      });
    }

    await this._caseActivityRepo.createActivity(
      {
        organizationId,
        action: 'case_created',
        description: `New case ${caseNumber} created`,
        entityType: 'case',
        entityId: newCase.id,
        userId: createdBy
      },
      { transaction }
    );

    __eventsToPublish.push(
      CaseEvents.caseCreated(newCase.id, organizationId, {
        caseNumber,
        patientName: [normalized.firstName, normalized.lastName].filter(Boolean).join(' ') || null
      })
    );

    const newCaseWithHierarchy = await this._caseRepo.findCaseHierarchyById(newCase.id, organizationId, {
      transaction
    });

    return { case: newCaseWithHierarchy };
  }
}
