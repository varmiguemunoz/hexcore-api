import { InvalidAssignedUserError } from '../../domain/lead.errors.js';

export class LeadReferencePolicy {
  constructor({ leadContactRepo, leadActivityRepo }) {
    this._leadContactRepo = leadContactRepo;
    this._leadActivityRepo = leadActivityRepo;
  }

  async validateReferences({ organizationId, assignedIntakeCoordinatorId, transaction }) {
    if (assignedIntakeCoordinatorId != null) {
      const assignee = await this._leadActivityRepo.findActiveOrgUserById(assignedIntakeCoordinatorId, organizationId, {
        transaction
      });
      if (!assignee) throw new InvalidAssignedUserError();
    }

    return { assignedIntakeCoordinatorId };
  }
}
