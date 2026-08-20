export class ListSoapNotesCommand {
  constructor({ soapRepo }) {
    this._soapRepo = soapRepo;
  }

  async execute({ caseId, patientId, organizationId, fromDate, toDate, status, page, limit }) {
    return this._soapRepo.findSoapNotes({
      caseId,
      patientId,
      organizationId,
      fromDate,
      toDate,
      status,
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 10
    });
  }
}
