import { CaseNotFoundError } from '../../domain/case.errors.js';
import { CaseEvents } from '../../domain/case.events.js';

const PATIENT_FIELDS = [
  'firstName',
  'middleName',
  'lastName',
  'email',
  'phone',
  'dateOfBirth',
  'address',
  'city',
  'state',
  'zipCode',
  'gender',
  'preferredLanguage',
  'preferredContact',
  'maritalStatus',
  'last4DigitsOfSSN',
  'emergencyContactName',
  'emergencyContactPhone',
  'emergencyContactRelation'
];

export class UpdateCasePatientCommand {
  constructor({ caseRepo, caseRepository, caseWriteSupportRepo, caseActivityRepo, unitOfWork, eventBus }) {
    this._caseRepository = caseRepository || caseRepo;
    this._caseWriteSupportRepo = caseWriteSupportRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ caseId, organizationId, updatedBy, patientData = {}, ...payload }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const caseToUpdate = await this._caseRepository.findCaseById({ caseId, organizationId }, { transaction });
      if (!caseToUpdate) throw new CaseNotFoundError(`Case with id ${caseId} not found`);

      const source = Object.keys(patientData).length > 0 ? patientData : payload;
      const fieldsToUpdate = {};

      PATIENT_FIELDS.forEach((field) => {
        if (source[field] !== undefined) fieldsToUpdate[field] = source[field];
      });

      if (fieldsToUpdate.dateOfBirth) fieldsToUpdate.dateOfBirth = new Date(fieldsToUpdate.dateOfBirth);

      const updatedFields = Object.keys(fieldsToUpdate);

      if (updatedFields.length > 0 && caseToUpdate.patientId) {
        await this._caseWriteSupportRepo.updatePatient(fieldsToUpdate, {
          where: { id: caseToUpdate.patientId, organizationId },
          transaction
        });

        await this._caseActivityRepo.createActivity(
          {
            organizationId,
            action: 'case_patient_updated',
            description: `Patient section of case ${caseToUpdate.caseNumber} was updated`,
            entityType: 'case',
            entityId: caseId,
            userId: updatedBy
          },
          { transaction }
        );

        if (this._eventBus) {
          __eventsToPublish.push(CaseEvents.caseUpdated(caseId, organizationId, updatedFields));
        }
      }

      const updatedCase = await this._caseRepository.findCaseHierarchyById(caseId, organizationId, {
        transaction
      });

      return {
        patientInformation: {
          id: updatedCase?.patient?.id || null,
          firstName: updatedCase?.patient?.firstName || null,
          middleName: updatedCase?.patient?.middleName || null,
          lastName: updatedCase?.patient?.lastName || null,
          email: updatedCase?.patient?.email || null,
          phone: updatedCase?.patient?.phone || null,
          dateOfBirth: updatedCase?.patient?.dateOfBirth || null,
          address: updatedCase?.patient?.address || null,
          city: updatedCase?.patient?.city || null,
          state: updatedCase?.patient?.state || null,
          zipCode: updatedCase?.patient?.zipCode || null,
          gender: updatedCase?.patient?.gender || null,
          maritalStatus: updatedCase?.patient?.maritalStatus || null,
          last4DigitsOfSSN: updatedCase?.patient?.last4DigitsOfSSN || null,
          preferredLanguage: updatedCase?.patient?.preferredLanguage || null,
          preferredContact: updatedCase?.patient?.preferredContact || null,
          emergencyContactName: updatedCase?.patient?.emergencyContactName || null,
          emergencyContactPhone: updatedCase?.patient?.emergencyContactPhone || null,
          emergencyContactRelation: updatedCase?.patient?.emergencyContactRelation || null
        }
      };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
