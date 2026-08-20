import { ProviderHasActiveAppointmentsError, ProviderNotFoundError } from '../../domain/scheduling.errors.js';

export class DeleteProvidersCommand {
  constructor({ schedulingRepo, unitOfWork }) {
    this._schedulingRepo = schedulingRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({ providerId, organizationId, deletedBy }) {
    return this._unitOfWork.run(async (transaction) => {
      const provider = await this._schedulingRepo.findProviderById(providerId, organizationId, { transaction });
      if (!provider) throw new ProviderNotFoundError();

      const activeAppointments = await this._schedulingRepo.countActiveAppointmentsByProvider(
        { providerId, organizationId },
        { transaction }
      );

      if (activeAppointments > 0) throw new ProviderHasActiveAppointmentsError();

      await this._schedulingRepo.updateProvider(
        { deletedAt: new Date(), updatedBy: deletedBy },
        { where: { id: providerId, organizationId }, transaction }
      );

      await this._schedulingRepo.createActivity(
        {
          organizationId,
          action: 'provider_deleted',
          description: `Provider ${provider.name} was deleted`,
          entityType: 'provider',
          entityId: providerId,
          userId: deletedBy
        },
        { transaction }
      );

      return { id: providerId, deletedAt: new Date() };
    });
  }
}
