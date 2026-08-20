import { LeadEvents } from '../../domain/lead.events.js';
import { LeadEntity } from '../../domain/lead.entity.js';
import { LeadResponseMapper } from '../lead.response-mapper.js';
import { isCaseNumberConflict } from '../../../../shared/errors/case-number-conflict.js';

const MAX_CASE_NUMBER_RETRIES = 3;

export class ConvertLeadToCaseCommand {
  constructor({ leadRepo, leadContactRepo, leadCaseSupportRepo, leadActivityRepo, unitOfWork, eventBus }) {
    this._repo = leadRepo;
    this._leadContactRepo = leadContactRepo;
    this._leadCaseSupportRepo = leadCaseSupportRepo;
    this._leadActivityRepo = leadActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ leadId, organizationId, convertedBy, caseType, incidentDate, incidentDescription, priority }) {
    // Pre-validate before burning a sequence number on an already-converted lead.
    const leadForCheck = await this._repo.findLeadWithPatient(leadId, organizationId);
    LeadEntity.assertExists(leadForCheck);
    const statusForCheck = await this._repo.findLeadStatusById(leadForCheck.statusId);
    LeadEntity.assertNotConverted(statusForCheck?.code);

    let eventToPublish = null;

    for (let attempt = 0; attempt < MAX_CASE_NUMBER_RETRIES; attempt++) {
      const caseNumber = await this._leadCaseSupportRepo.generateCaseNumber(organizationId);
      try {
        const result = await this._unitOfWork.run(async (transaction) => {
          const lead = await this._repo.findLeadWithPatient(leadId, organizationId, { transaction });
          LeadEntity.assertExists(lead);

          const currentStatus = await this._repo.findLeadStatusById(lead.statusId);
          LeadEntity.assertNotConverted(currentStatus?.code);

          const defaultCaseStatus = await this._leadCaseSupportRepo.findCaseStatusByCode('new_case');

          const resolvedCaseType = caseType ?? lead.caseType ?? null;
          const resolvedLeadSource = lead.source?.triggersField ?? lead.source?.name ?? null;
          const resolvedReferralAttribution =
            lead.source?.code === 'digital_marketing' ? (lead.marketingChannel?.name ?? null) : null;

          const newCase = await this._leadCaseSupportRepo.createCase(
            {
              organizationId,
              caseNumber,
              patientId: lead.patientId,
              statusId: defaultCaseStatus.id,
              originalLeadId: leadId,
              assignedToId: lead.assignedIntakeCoordinatorId ?? null,
              caseType: resolvedCaseType,
              incidentType: resolvedCaseType,
              priority: priority ?? null,
              caseDescription: incidentDescription ?? lead.incidentDescription ?? '',
              incidentDate: incidentDate ? new Date(incidentDate) : lead.dateOfIncident,
              convertedFromLeadAt: new Date(),
              referralPartnerId: lead.referralPartnerId ?? null,
              referralSourceId: lead.sourceId ?? null,
              leadSource: resolvedLeadSource,
              referralAttribution: resolvedReferralAttribution,
              createdBy: convertedBy
            },
            { transaction }
          );

          const convertedStatus = await this._repo.findLeadStatusByCode('converted');
          const convertedAt = new Date();

          await this._repo.updateLead(
            leadId,
            {
              statusId: convertedStatus?.id ?? lead.statusId,
              convertedAt,
              convertedBy,
              convertedToCaseId: newCase.id
            },
            { transaction }
          );

          await Promise.all([
            this._leadActivityRepo.logActivity(
              {
                organizationId,
                action: 'lead_converted',
                description: `Lead converted to case ${newCase.caseNumber}`,
                entityType: 'lead',
                entityId: leadId,
                userId: convertedBy
              },
              { transaction }
            ),
            this._leadActivityRepo.logActivity(
              {
                organizationId,
                action: 'case_created',
                description: `Case ${newCase.caseNumber} created from lead conversion`,
                entityType: 'case',
                entityId: newCase.id,
                userId: convertedBy
              },
              { transaction }
            )
          ]);

          eventToPublish = LeadEvents.leadConverted({
            leadId: lead.id,
            organizationId: lead.organizationId,
            caseId: newCase.id,
            caseNumber: newCase.caseNumber,
            leadName: [lead.firstName, lead.lastName].filter(Boolean).join(' ') || null,
            convertedBy,
            assignedTo: lead.assignedIntakeCoordinatorId ?? null
          });

          return LeadResponseMapper.toConvertLeadResponse({ ...lead, convertedAt }, newCase);
        });

        if (eventToPublish) await this._eventBus.publish(eventToPublish);
        return result;
      } catch (err) {
        if (attempt < MAX_CASE_NUMBER_RETRIES - 1 && isCaseNumberConflict(err)) continue;
        throw err;
      }
    }
  }
}
