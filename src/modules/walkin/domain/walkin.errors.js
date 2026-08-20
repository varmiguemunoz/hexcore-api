import { BadRequestError, ConflictError, NotFoundError, ForbiddenError } from '../../../shared/errors/app.error.js';

export class WalkinFeatureDisabledError extends ForbiddenError {
  constructor() {
    super('Walk-in feature is not enabled for this organization');
  }
}

export class WalkinNotFoundError extends NotFoundError {
  constructor() {
    super('Walk-in queue entry not found');
  }
}

export class WalkinDeviceNotFoundError extends NotFoundError {
  constructor() {
    super('Walk-in device not found');
  }
}

export class InvalidWalkinStateTransitionError extends BadRequestError {
  constructor(currentStatus, targetStatus) {
    super(`Cannot transition walk-in entry from "${currentStatus}" to "${targetStatus}"`);
  }
}

export class WalkinAlreadyLinkedError extends ConflictError {
  constructor(field) {
    super(`Walk-in entry already has a linked ${field}`);
  }
}

export class ClinicLocationNotFoundError extends NotFoundError {
  constructor() {
    super('Clinic location not found');
  }
}

export class WalkinTerminalStateError extends BadRequestError {
  constructor() {
    super('Walk-in entry is already in a terminal state');
  }
}
