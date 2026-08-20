import { ClinicLocationNotFoundError } from '../../domain/scheduling.errors.js';

export class CreateProvidersCommand {
  constructor({ schedulingRepo, schedulingConfigRepo, unitOfWork }) {
    this._schedulingRepo = schedulingRepo;
    this._schedulingConfigRepo = schedulingConfigRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ organizationId, clinicLocationId, ...data }) {
    if (clinicLocationId != null) {
      const location = await this._schedulingConfigRepo.findClinicLocationById(clinicLocationId, organizationId);
      if (!location) throw new ClinicLocationNotFoundError();
    }

    const provider = await this._unitOfWork.run(async (transaction) => {
      const created = await this._schedulingRepo.createProvider({ ...data, organizationId }, { transaction });

      if (clinicLocationId != null) {
        await this._schedulingRepo.createProviderLocation(
          { organizationId, providerId: created.id, clinicLocationId, isPrimary: true },
          { transaction }
        );
      }

      return this._schedulingRepo.findProviderByIdWithLocation(created.id, organizationId, { transaction });
    });

    return { provider };
  }
}
