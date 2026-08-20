import { NotFoundError, BadRequestError } from '../../../shared/errors/app.error.js';

export class LienNegotiationNotFoundError extends NotFoundError {
  constructor(message = 'Lien negotiation not found') {
    super(message);
    this.code = 'LIEN_NEGOTIATION_NOT_FOUND';
  }
}

export class LienNegotiationNotPendingError extends BadRequestError {
  constructor(message = 'Only pending lien negotiations can be modified') {
    super(message);
    this.code = 'LIEN_NEGOTIATION_NOT_PENDING';
  }
}

export class LienSettlementBelowThresholdError extends BadRequestError {
  constructor({ settlementPercent, minSettlementPercent }) {
    super(
      `Final amount must be at least ${minSettlementPercent}% of the original. ` +
        `Provided settlement is ${settlementPercent.toFixed(2)}%.`
    );
    this.code = 'LIEN_SETTLEMENT_BELOW_THRESHOLD';
    this.details = { settlementPercent, minSettlementPercent };
  }
}

export class InvalidLienNegotiationAmountError extends BadRequestError {
  constructor(message) {
    super(message);
    this.code = 'INVALID_LIEN_NEGOTIATION_AMOUNT';
  }
}
