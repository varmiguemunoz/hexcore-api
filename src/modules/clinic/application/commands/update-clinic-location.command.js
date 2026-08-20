import { ClinicNotFoundError } from '../../domain/clinic.errors.js';
import { ClinicEvents } from '../../domain/clinic.events.js';
import { normalizeClinicBusinessHours, normalizeClinicLocationType } from '../../domain/clinic.normalizer.js';

const LOCATION_FIELDS = ['locationType', 'hours', 'address1', 'address2', 'city', 'state', 'zip', 'country'];

export class UpdateClinicLocationCommand {
  constructor({ clinicRepo, unitOfWork, eventBus }) {
    this._clinicRepo = clinicRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ clinicId, organizationId, updatedBy, ...payload }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const clinic = await this._clinicRepo.findClinicById({ clinicId, organizationId }, { transaction });
      if (!clinic) throw new ClinicNotFoundError();

      const fieldsToUpdate = {};
      LOCATION_FIELDS.forEach((field) => {
        if (payload[field] === undefined) return;
        if (field === 'hours') {
          fieldsToUpdate[field] = normalizeClinicBusinessHours(payload[field]);
        } else if (field === 'locationType') {
          fieldsToUpdate[field] = normalizeClinicLocationType(payload[field]);
        } else {
          fieldsToUpdate[field] = payload[field];
        }
      });

      await this._clinicRepo.updateClinic(
        { ...fieldsToUpdate, updatedBy },
        { where: { id: clinicId, organizationId }, transaction }
      );

      const updatedClinic = await this._clinicRepo.findClinicById({ clinicId, organizationId }, { transaction });

      await this._clinicRepo.updateLinkedContact({
        clinicId,
        organizationId,
        fields: {
          address1: updatedClinic.address1,
          address2: updatedClinic.address2,
          city: updatedClinic.city,
          state: updatedClinic.state,
          zip: updatedClinic.zip
        },
        transaction
      });

      const updatedFields = Object.keys(fieldsToUpdate);

      await this._clinicRepo.createActivity(
        {
          organizationId,
          action: 'clinic_location_updated',
          description: `Clinic ${updatedClinic.id} location fields updated`,
          entityType: 'clinic',
          entityId: updatedClinic.id,
          userId: updatedBy,
          metadata: { updatedFields }
        },
        { transaction }
      );

      __eventsToPublish.push(ClinicEvents.clinicUpdated(clinicId, organizationId));

      return { clinic: updatedClinic };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
