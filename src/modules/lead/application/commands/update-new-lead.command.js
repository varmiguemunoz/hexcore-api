import { LeadEvents } from '../../domain/lead.events.js';
import { LeadEntity } from '../../domain/lead.entity.js';
import { PATIENT_FIELDS, LEAD_UPDATE_FIELDS } from '../../domain/lead.fields.js';
import { normalizeLeadAliases } from '../../domain/lead.normalizer.js';
import { LeadResponseMapper } from '../lead.response-mapper.js';
import { leadPatchPolicy } from '../policies/lead-patch.policy.js';

export class UpdateNewLeadCommand {
  constructor({ leadRepo, leadActivityRepo, unitOfWork, eventBus, leadValidationService }) {
    this._repo = leadRepo;
    this._leadActivityRepo = leadActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
    this._leadValidationService = leadValidationService;
  }

  async execute({ leadId, organizationId, updatedBy, patient: nestedPatient, ...leadFields }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const sanitizedLeadFields = normalizeLeadAliases(leadPatchPolicy(leadFields));

      const lead = await this._repo.findLeadById(leadId, organizationId, { transaction });
      LeadEntity.assertExists(lead);

      const { assignedIntakeCoordinatorId } = await this._leadValidationService.validateReferences({
        organizationId,
        assignedIntakeCoordinatorId: sanitizedLeadFields.assignedIntakeCoordinatorId,
        transaction
      });
      if (sanitizedLeadFields.assignedIntakeCoordinatorId !== undefined) {
        sanitizedLeadFields.assignedIntakeCoordinatorId = assignedIntakeCoordinatorId;
      }

      const patientData = {};
      const patientSource = nestedPatient ?? sanitizedLeadFields;
      PATIENT_FIELDS.forEach((f) => {
        if (patientSource[f] !== undefined) patientData[f] = patientSource[f];
      });

      if (Object.keys(patientData).length > 0) {
        await this._repo.updatePatient(lead.patientId, patientData, { transaction });
      }

      const leadUpdateFields = {};
      LEAD_UPDATE_FIELDS.forEach((f) => {
        if (sanitizedLeadFields[f] !== undefined) leadUpdateFields[f] = sanitizedLeadFields[f];
      });
      leadUpdateFields.updatedBy = updatedBy;

      if (Object.keys(leadUpdateFields).length > 0) {
        await this._repo.updateLead(leadId, leadUpdateFields, { transaction });
      }

      await this._leadActivityRepo.logActivity(
        {
          organizationId,
          action: 'lead_updated',
          description: 'Lead information was updated',
          entityType: 'lead',
          entityId: leadId,
          userId: updatedBy
        },
        { transaction }
      );

      const updatedLead = await this._repo.getLeadWithPatientById(leadId, { transaction });
      __eventsToPublish.push(LeadEvents.leadUpdated(updatedLead));

      return LeadResponseMapper.toUpdateNewLeadResponse(updatedLead);
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
