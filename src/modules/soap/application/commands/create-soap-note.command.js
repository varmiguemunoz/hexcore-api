import { SoapEntity } from '../../domain/soap.entity.js';
import { SoapEvents } from '../../domain/soap.events.js';

export class CreateSoapNoteCommand {
  constructor({ soapRepo, unitOfWork, eventBus }) {
    this._soapRepo = soapRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({
    caseId,
    organizationId,
    templateKey,
    subjective,
    objective,
    assessment,
    plan,
    accidentDate,
    painScale,
    bodyParts,
    createdBy
  }) {
    const __events = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const caseItem = await this._soapRepo.findCaseById(caseId, organizationId, { transaction });
      SoapEntity.assertCaseExists(caseItem);

      const template = await this._soapRepo.findTemplateByKey(templateKey, { transaction });
      SoapEntity.assertTemplateExists(template, templateKey);

      const note = await this._soapRepo.createSoapNote(
        SoapEntity.buildCreateData(
          {
            organizationId,
            caseId,
            accidentDate,
            painScale,
            bodyParts,
            subjective,
            objective,
            assessment,
            plan,
            createdBy
          },
          caseItem,
          template
        ),
        { transaction }
      );

      await this._soapRepo.logActivity(
        {
          organizationId,
          action: 'soap_note_created',
          description: `SOAP note created using template "${template.name}"`,
          entityType: 'case',
          entityId: caseId,
          userId: createdBy,
          metadata: { soapNoteId: note.id, templateKey }
        },
        { transaction }
      );

      __events.push(SoapEvents.soapNoteCreated(caseId, organizationId, note.id));

      return note;
    });

    for (const event of __events) await this._eventBus.publish(event);

    return result;
  }
}
