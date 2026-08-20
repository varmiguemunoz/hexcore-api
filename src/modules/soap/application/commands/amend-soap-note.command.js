import { SoapEntity } from '../../domain/soap.entity.js';
import { SoapEvents } from '../../domain/soap.events.js';

export class AmendSoapNoteCommand {
  constructor({ soapRepo, unitOfWork, eventBus }) {
    this._soapRepo = soapRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ noteId, caseId, organizationId, reason, userId }) {
    const __events = [];

    const result = await this._unitOfWork.run(async (transaction) => {
      const note = await this._soapRepo.findSoapNoteById(noteId, caseId, organizationId, { transaction });
      SoapEntity.assertNoteExists(note);
      SoapEntity.assertAmendable(note);

      await this._soapRepo.createSoapNoteVersion(SoapEntity.buildVersionSnapshot(note, { amendedBy: userId, reason }), {
        transaction
      });

      const amended = await this._soapRepo.updateSoapNote(noteId, SoapEntity.buildAmendData(note, userId), {
        transaction
      });

      await this._soapRepo.logActivity(
        {
          organizationId,
          action: 'soap_note_amended',
          description: reason ? `SOAP note amended: ${reason}` : 'SOAP note amended',
          entityType: 'case',
          entityId: caseId,
          userId,
          metadata: { soapNoteId: noteId, previousVersion: note.version, newVersion: note.version + 1 }
        },
        { transaction }
      );

      __events.push(SoapEvents.soapNoteAmended(caseId, organizationId, noteId));

      return amended;
    });

    for (const event of __events) await this._eventBus.publish(event);

    return result;
  }
}
