import { ProviderNotFoundError, ClinicLocationNotFoundError } from '../../domain/scheduling.errors.js';

const PROVIDER_UPDATE_FIELDS = [
  'name',
  'phone',
  'email',
  'role',
  'specialty',
  'businessHours',
  'calendarColor',
  'active'
];

export class UpdateProvidersCommand {
  constructor({ schedulingRepo, schedulingConfigRepo, unitOfWork }) {
    this._schedulingRepo = schedulingRepo;
    this._schedulingConfigRepo = schedulingConfigRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ providerId, organizationId, updatedBy, clinicLocationId, ...payload }) {
    return this._unitOfWork.run(async (transaction) => {
      const provider = await this._schedulingRepo.findProviderById(providerId, organizationId, { transaction });
      if (!provider) throw new ProviderNotFoundError();

      if (clinicLocationId !== undefined && clinicLocationId !== null) {
        const location = await this._schedulingConfigRepo.findClinicLocationById(clinicLocationId, organizationId, {
          transaction
        });

        if (!location) throw new ClinicLocationNotFoundError();

        await this._schedulingRepo.deleteProviderLocations(providerId, { transaction });
        await this._schedulingRepo.createProviderLocation(
          { organizationId, providerId, clinicLocationId, isPrimary: true },
          { transaction }
        );
      }

      const fieldsToUpdate = {};
      for (const field of PROVIDER_UPDATE_FIELDS) {
        if (payload[field] !== undefined) fieldsToUpdate[field] = payload[field];
      }

      await this._schedulingRepo.updateProvider(
        { ...fieldsToUpdate, updatedBy },
        { where: { id: providerId, organizationId }, transaction }
      );

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'provider_updated',
          description: `Provider ${provider.name} was updated`,
          entityType: 'provider',
          entityId: providerId,
          userId: updatedBy,
          metadata: { updatedFields: Object.keys(fieldsToUpdate) }
        },
        { transaction }
      );

      const updatedProvider = await this._schedulingRepo.findProviderByIdWithLocation(providerId, organizationId, {
        transaction
      });

      return { provider: updatedProvider };
    });
  }
}
