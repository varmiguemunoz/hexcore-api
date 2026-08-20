import { LeadEvents } from '../../domain/lead.events.js';
import { LeadEntity } from '../../domain/lead.entity.js';
import { LeadResponseMapper } from '../lead.response-mapper.js';

export class CreateNewLeadCommand {
  constructor({
    leadRepo,
    leadCaseSupportRepo,
    leadActivityRepo,
    unitOfWork,
    eventBus,
    leadValidationService,
    contactSyncService
  }) {
    this._repo = leadRepo;
    this._leadCaseSupportRepo = leadCaseSupportRepo;
    this._leadActivityRepo = leadActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
    this._leadValidationService = leadValidationService;
    this._contactSyncService = contactSyncService;
  }

  async execute({ organizationId, createdBy, ...fields }) {
    const __eventsToPublish = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const lead = LeadEntity.fromInput(fields);

      const { assignedIntakeCoordinatorId } = await this._leadValidationService.validateReferences({
        organizationId,
        assignedIntakeCoordinatorId: lead.assignedIntakeCoordinatorId,
        transaction
      });

      lead.assignedIntakeCoordinatorId = assignedIntakeCoordinatorId;

      let patient = await this._repo.findPatientByEmail(organizationId, lead.email, { transaction });
      if (!patient)
        patient = await this._repo.createPatient({ organizationId, ...lead.toPatientData() }, { transaction });

      const existingActiveLead = await this._repo.findActiveLeadDuplicateByContact(
        { organizationId, email: lead.email, phone: lead.phone },
        { transaction }
      );

      LeadEntity.assertNoDuplicate(existingActiveLead);

      if (this._contactSyncService) {
        await this._contactSyncService.syncPersonal(
          { organizationId, createdFrom: 'lead', sourceId: patient.id, ...lead.toContactData() },
          { transaction }
        );
      }

      const requestedStatus = fields.status ? await this._repo.findLeadStatusByCode(fields.status) : null;
      const defaultStatus = requestedStatus ?? (await this._repo.findLeadStatusByCode('new_lead'));

      LeadEntity.assertDefaultStatusExists(defaultStatus);

      const newLead = await this._repo.createLead(
        { organizationId, patientId: patient.id, statusId: defaultStatus.id, ...lead.toLeadData(), createdBy },
        { transaction }
      );

      await this._leadActivityRepo.logActivity(
        {
          organizationId,
          action: 'lead_created',
          description: lead.buildCreationDescription(patient),
          entityType: 'lead',
          entityId: newLead.id,
          userId: createdBy
        },
        { transaction }
      );

      __eventsToPublish.push(LeadEvents.leadCreated(newLead));

      return LeadResponseMapper.toCreateResponse(newLead, patient);
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
