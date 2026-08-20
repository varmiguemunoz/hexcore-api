import { extractFiles } from '../../../shared/utils/extract-files.js';

export class ImportController {
  constructor({ uploadLeadCommand, uploadCaseCommand, uploadPartnerCommand, uploadClinicCommand }) {
    this._uploadLead = uploadLeadCommand;
    this._uploadCase = uploadCaseCommand;
    this._uploadPartner = uploadPartnerCommand;
    this._uploadClinic = uploadClinicCommand;

    this.importLeads = this.importLeads.bind(this);
    this.importCases = this.importCases.bind(this);
    this.importPartners = this.importPartners.bind(this);
    this.importClinics = this.importClinics.bind(this);
  }

  async _extractSingleFile(request, reply) {
    const files = await extractFiles(request);
    if (files.length !== 1) {
      reply.code(400).send({
        success: false,
        message: 'Exactly one CSV file is required',
        data: { errors: [{ code: 'INVALID_FILE_COUNT', message: 'Send one file in field "file"' }] }
      });
      return null;
    }
    return files[0];
  }

  _importFailure(reply, entity, data) {
    return reply.code(400).send({
      success: false,
      message: `${entity} CSV import failed`,
      data: { summary: data.summary, errors: data.errors, warnings: data.warnings || [] }
    });
  }

  async importLeads(request, reply) {
    const { organizationId, userId } = request.redisData;
    const file = await this._extractSingleFile(request, reply);
    if (!file) return;
    const data = await this._uploadLead.execute({ organizationId, userId, file });
    if (!data.success) return this._importFailure(reply, 'Lead', data);
    return reply.code(200).send({ success: true, message: 'Lead CSV imported successfully', data });
  }

  async importCases(request, reply) {
    const { organizationId, userId } = request.redisData;
    const file = await this._extractSingleFile(request, reply);
    if (!file) return;
    const data = await this._uploadCase.execute({ organizationId, userId, file });
    if (!data.success) return this._importFailure(reply, 'Case', data);
    return reply.code(200).send({ success: true, message: 'Case CSV imported successfully', data });
  }

  async importPartners(request, reply) {
    const { organizationId, userId } = request.redisData;
    const file = await this._extractSingleFile(request, reply);
    if (!file) return;
    const data = await this._uploadPartner.execute({ organizationId, userId, file });
    if (!data.success) return this._importFailure(reply, 'Partner', data);
    return reply.code(200).send({ success: true, message: 'Partner CSV imported successfully', data });
  }

  async importClinics(request, reply) {
    const { organizationId, userId } = request.redisData;
    const file = await this._extractSingleFile(request, reply);
    if (!file) return;
    const data = await this._uploadClinic.execute({ organizationId, userId, file });
    if (!data.success) return this._importFailure(reply, 'Clinic', data);
    return reply.code(200).send({ success: true, message: 'Clinic CSV imported successfully', data });
  }
}
