export class GetSoapTemplatesQuery {
  constructor({ soapRepo }) {
    this._soapRepo = soapRepo;
  }

  async execute() {
    return this._soapRepo.findAllTemplates();
  }
}
