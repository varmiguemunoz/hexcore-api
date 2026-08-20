import { CaseNotFoundError } from '../../domain/case.errors.js';
import { BadRequestError } from '../../../../shared/errors/app.error.js';

const ALLOWED_ACTIONS = ['view', 'download', 'delete'];

export class LogCaseFileAccessCommand {
  constructor({ caseFileRepo }) {
    this._caseFileRepo = caseFileRepo;
  }

  async execute({ organizationId, caseId, caseFileId, userId, action, ipAddress, userAgent }) {
    if (!ALLOWED_ACTIONS.includes(action)) {
      throw new BadRequestError(`Invalid action: ${action}`);
    }

    const file = await this._caseFileRepo.findCaseFileById({ organizationId, caseId, caseFileId });
    if (!file) throw new CaseNotFoundError(`Case file with id ${caseFileId} not found`);

    await this._caseFileRepo.logAccess({ organizationId, caseFileId, userId, action, ipAddress, userAgent });
  }
}
