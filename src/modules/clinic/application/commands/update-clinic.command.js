import { ClinicEmailConflictError, ClinicNotFoundError } from '../../domain/clinic.errors.js';
import { ClinicEvents } from '../../domain/clinic.events.js';
import { normalizeClinicPersistFields } from '../../domain/clinic.normalizer.js';

export class UpdateClinicCommand {
  constructor({ clinicRepo, unitOfWork, eventBus }) {
    this._clinicRepo = clinicRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ clinicId, organizationId, updatedBy, medicalPracticeAreaIds, ...fields }) {
    const __eventsToPublish = [];
    const persistableFields = normalizeClinicPersistFields(fields);

    const result = await this._unitOfWork.run(async (transaction) => {
      const clinic = await this._clinicRepo.findClinicById({ clinicId, organizationId }, { transaction });
      if (!clinic) throw new ClinicNotFoundError();

      if (persistableFields.email) {
        const duplicate = await this._clinicRepo.findClinicByEmailExcluding(
          {
            email: persistableFields.email,
            organizationId,
            excludeId: clinicId
          },
          { transaction }
        );

        if (duplicate) throw new ClinicEmailConflictError();
      }

      const updateFields = { ...persistableFields, updatedBy };
      const changedKeys = Object.keys(persistableFields);

      if (changedKeys.length > 0) {
        await this._clinicRepo.updateClinic(updateFields, { where: { id: clinicId, organizationId }, transaction });
      }

      if (Array.isArray(medicalPracticeAreaIds)) {
        await this._clinicRepo.replaceClinicMedicalPracticeAreas(
          { clinicId, organizationId, medicalPracticeAreaIds },
          { transaction }
        );
        changedKeys.push('medicalPracticeAreas');
      }

      const touchesLinkedContact = [
        'providerName',
        'email',
        'phone',
        'address1',
        'address2',
        'city',
        'state',
        'zip'
      ].some((key) => persistableFields[key] !== undefined);
      if (touchesLinkedContact) {
        await this._clinicRepo.updateLinkedContact({
          clinicId,
          organizationId,
          fields: persistableFields,
          transaction
        });
      }

      const updatedClinic = await this._clinicRepo.findClinicHierarchyById(
        { clinicId, organizationId },
        { transaction }
      );

      if (changedKeys.length > 0) {
        await this._clinicRepo.createActivity(
          {
            organizationId,
            action: 'clinic_updated',
            description: `Clinic ${updatedClinic.id} updated`,
            entityType: 'clinic',
            entityId: updatedClinic.id,
            userId: updatedBy || null,
            metadata: { updatedFields: changedKeys }
          },
          { transaction }
        );

        __eventsToPublish.push(ClinicEvents.clinicUpdated(clinicId, organizationId, { locationName: updatedClinic.locationName ?? null }));
      }

      return { clinic: updatedClinic };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
