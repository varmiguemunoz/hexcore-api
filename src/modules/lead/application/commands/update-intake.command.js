import { LeadEvents } from '../../domain/lead.events.js';
import { LeadEntity } from '../../domain/lead.entity.js';
import { LEAD_UPDATE_FIELDS } from '../../domain/lead.fields.js';
import { normalizeLeadAliases } from '../../domain/lead.normalizer.js';
import { LeadResponseMapper } from '../lead.response-mapper.js';
import { leadPatchPolicy } from '../policies/lead-patch.policy.js';

const INTAKE_FIELDS = [...LEAD_UPDATE_FIELDS, 'statusId'];

export class UpdateIntakeCommand {
  constructor({ leadRepo, leadActivityRepo, unitOfWork, eventBus }) {
    this._leadRepo = leadRepo;
    this._leadActivityRepo = leadActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ leadId, organizationId, updatedBy, ...payload }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const normalized = normalizeLeadAliases(leadPatchPolicy(payload));

      const lead = await this._leadRepo.findLeadById(leadId, organizationId, { transaction });
      LeadEntity.assertExists(lead);

      if (normalized.status !== undefined) {
        const statusRecord = await this._leadRepo.findLeadStatusByCode(normalized.status);
        if (statusRecord) normalized.statusId = statusRecord.id;
        delete normalized.status;
      }

      const intakeFields = {};
      INTAKE_FIELDS.forEach((field) => {
        if (normalized[field] !== undefined) intakeFields[field] = normalized[field];
      });

      intakeFields.updatedBy = updatedBy;
      await this._leadRepo.updateLead(leadId, intakeFields, { transaction });

      await this._leadActivityRepo.logActivity(
        {
          organizationId,
          action: 'lead_intake_updated',
          description: 'Lead intake section was updated',
          entityType: 'lead',
          entityId: leadId,
          userId: updatedBy
        },
        { transaction }
      );

      const updatedLead = await this._leadRepo.findLeadHierarchyById(leadId, organizationId, { transaction });

      if (this._eventBus) {
        __eventsToPublish.push(LeadEvents.leadUpdated(updatedLead));
      }

      return LeadResponseMapper.toUpdateIntakeResponse(updatedLead);
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
