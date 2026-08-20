import { SoapEntity } from '../../domain/soap.entity.js';
import { SoapEvents } from '../../domain/soap.events.js';

export class FinalizeSoapNoteCommand {
  constructor({ soapRepo, unitOfWork, eventBus }) {
    this._soapRepo = soapRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ noteId, caseId, organizationId, userId }) {
    const __events = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const note = await this._soapRepo.findSoapNoteById(noteId, caseId, organizationId, { transaction });
      SoapEntity.assertNoteExists(note);
      SoapEntity.assertFinalizable(note);

      const finalized = await this._soapRepo.updateSoapNote(noteId, SoapEntity.buildFinalizeData(userId), {
        transaction
      });

      await this._soapRepo.logActivity(
        {
          organizationId,
          action: 'soap_note_finalized',
          description: 'SOAP note finalized and signed',
          entityType: 'case',
          entityId: caseId,
          userId,
          metadata: { soapNoteId: noteId, version: note.version }
        },
        { transaction }
      );

      __events.push(SoapEvents.soapNoteFinalized(caseId, organizationId, noteId));

      return finalized;
    });

    for (const event of __events) await this._eventBus.publish(event);

    return result;
  }
}
