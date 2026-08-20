import { LeadEvents } from '../../domain/lead.events.js';
import { LeadEntity } from '../../domain/lead.entity.js';
import { PATIENT_FIELDS } from '../../domain/lead.fields.js';
import { LeadResponseMapper } from '../lead.response-mapper.js';

export class UpdatePatientCommand {
  constructor({ leadRepo, leadActivityRepo, unitOfWork, eventBus }) {
    this._leadRepo = leadRepo;
    this._leadActivityRepo = leadActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ leadId, organizationId, updatedBy, ...payload }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const lead = await this._leadRepo.findLeadById(leadId, organizationId, { transaction });
      LeadEntity.assertExists(lead);

      const patientFields = {};

      PATIENT_FIELDS.forEach((field) => {
        if (payload[field] !== undefined) patientFields[field] = payload[field];
      });

      await this._leadRepo.updatePatient(lead.patientId, patientFields, { transaction });

      await this._leadActivityRepo.logActivity(
        {
          organizationId,
          action: 'lead_patient_updated',
          description: 'Lead patient section was updated',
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

      return LeadResponseMapper.toUpdatePatientResponse(updatedLead);
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
