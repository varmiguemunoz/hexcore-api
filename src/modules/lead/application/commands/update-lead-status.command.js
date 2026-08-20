import { LeadEvents } from '../../domain/lead.events.js';
import { LeadEntity } from '../../domain/lead.entity.js';
import { LeadResponseMapper } from '../lead.response-mapper.js';

export class UpdateLeadStatusCommand {
  constructor({ leadRepo, leadActivityRepo, unitOfWork, eventBus }) {
    this._repo = leadRepo;
    this._leadActivityRepo = leadActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ leadId, organizationId, status, notes, updatedBy }) {
    const { updatedLead, previousStatusCode } = await this._unitOfWork.run(async (transaction) => {
      const lead = await this._repo.findLeadById(leadId, organizationId, { transaction });
      LeadEntity.assertExists(lead);

      const currentStatus = await this._repo.findLeadStatusById(lead.statusId);
      const newStatus = await this._repo.findLeadStatusByCode(status);

      const updateData = { updatedBy };
      if (newStatus) updateData.statusId = newStatus.id;

      await this._repo.updateLead(leadId, updateData, { transaction });

      await this._leadActivityRepo.logActivity(
        {
          organizationId,
          action: 'lead_status_changed',
          description: notes ?? `Status updated to ${status}`,
          entityType: 'lead',
          entityId: leadId,
          userId: updatedBy,
          metadata: {
            previousStatusCode: currentStatus?.code ?? null,
            newStatusCode: status
          }
        },
        { transaction }
      );

      const updated = await this._repo.findLeadWithPatient(leadId, { transaction });
      return { updatedLead: updated, previousStatusCode: currentStatus?.code ?? null };
    });

    await this._eventBus.publish(
      LeadEvents.leadStatusChanged({ lead: updatedLead, oldStatus: previousStatusCode, newStatus: status })
    );

    return LeadResponseMapper.toUpdateLeadStatusResponse(updatedLead);
  }
}
