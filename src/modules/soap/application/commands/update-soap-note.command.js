import { SoapEntity } from '../../domain/soap.entity.js';
import { SoapEvents } from '../../domain/soap.events.js';

export class UpdateSoapNoteCommand {
  constructor({ soapRepo, unitOfWork, eventBus }) {
    this._soapRepo = soapRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({
    noteId,
    caseId,
    organizationId,
    subjective,
    objective,
    assessment,
    plan,
    accidentDate,
    painScale,
    bodyParts,
    updatedBy
  }) {
    const __events = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const note = await this._soapRepo.findSoapNoteById(noteId, caseId, organizationId, { transaction });
      SoapEntity.assertNoteExists(note);
      SoapEntity.assertEditable(note);

      const updated = await this._soapRepo.updateSoapNote(
        noteId,
        SoapEntity.buildUpdateData({
          subjective,
          objective,
          assessment,
          plan,
          accidentDate,
          painScale,
          bodyParts,
          updatedBy
        }),
        { transaction }
      );

      await this._soapRepo.logActivity(
        {
          organizationId,
          action: 'soap_note_updated',
          description: 'SOAP note updated',
          entityType: 'case',
          entityId: caseId,
          userId: updatedBy,
          metadata: { soapNoteId: noteId }
        },
        { transaction }
      );

      __events.push(SoapEvents.soapNoteUpdated(caseId, organizationId, noteId));

      return updated;
    });

    for (const event of __events) await this._eventBus.publish(event);

    return result;
  }
}
