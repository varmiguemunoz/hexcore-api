import { LeadEvents } from '../../domain/lead.events.js';
import { LeadEntity } from '../../domain/lead.entity.js';

export class DeleteLeadCommand {
  constructor({ leadRepo, leadActivityRepo, unitOfWork, eventBus }) {
    this._repo = leadRepo;
    this._leadActivityRepo = leadActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ leadId, organizationId, deletedBy }) {
    const lead = await this._unitOfWork.run(async (transaction) => {
      const existingLead = await this._repo.findLeadById(leadId, organizationId, { transaction });
      LeadEntity.assertExists(existingLead);

      await this._repo.softDeleteLead(leadId, { transaction });
      await this._leadActivityRepo.logActivity(
        {
          organizationId,
          action: 'lead_deleted',
          description: 'Lead was deleted',
          entityType: 'lead',
          entityId: leadId,
          userId: deletedBy
        },
        { transaction }
      );

      return existingLead;
    });

    await this._eventBus.publish(LeadEvents.leadDeleted(lead));
  }
}
