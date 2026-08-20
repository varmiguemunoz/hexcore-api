import { SoapEntity } from '../../domain/soap.entity.js';

export class GetSoapNoteCommand {
  constructor({ soapRepo }) {
    this._soapRepo = soapRepo;
  }

  async execute({ noteId, caseId, organizationId, userId }) {
    const note = await this._soapRepo.findSoapNoteById(noteId, caseId, organizationId);
    SoapEntity.assertNoteExists(note);

    await this._soapRepo.logActivity({
      organizationId,
      action: 'soap_note_viewed',
      description: 'SOAP note viewed',
      entityType: 'case',
      entityId: caseId,
      userId,
      metadata: { soapNoteId: noteId }
    });

    return note;
  }
}
