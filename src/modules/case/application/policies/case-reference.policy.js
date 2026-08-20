import { ValidationError } from '../../../../shared/errors/app.error.js';

export class CaseReferencePolicy {
  constructor({ caseRepo, caseActivityRepo }) {
    this._caseRepo = caseRepo;
    this._caseActivityRepo = caseActivityRepo;
  }

  async validateReferences({ organizationId, assignedToId, transaction }) {
    if (assignedToId != null) {
      const assignedOrgUser = await this._caseActivityRepo.findOrganizationUserByID(
        { userId: assignedToId, organizationId },
        { transaction }
      );

      if (!assignedOrgUser) {
        throw new ValidationError([
          {
            field: 'assignedToId',
            message: 'assignedToId is invalid or not a member of this organization'
          }
        ]);
      }
    }

    return { assignedToId };
  }
}
