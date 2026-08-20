import { CaseNotFoundError } from './case.errors.js';
import {
  LienNegotiationNotFoundError,
  LienNegotiationNotPendingError,
  LienSettlementBelowThresholdError,
  InvalidLienNegotiationAmountError
} from './lien-negotiation.errors.js';

const DEFAULT_MIN_SETTLEMENT_PERCENT = 60;

function toPositiveAmount(value, fieldName) {
  if (value === null || value === undefined) {
    throw new InvalidLienNegotiationAmountError(`${fieldName} is required`);
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new InvalidLienNegotiationAmountError(`${fieldName} must be a positive number`);
  }
  return num;
}

export class LienNegotiationEntity {
  static assertCaseExists(caseItem) {
    if (!caseItem) throw new CaseNotFoundError();
  }

  static assertExists(negotiation) {
    if (!negotiation) throw new LienNegotiationNotFoundError();
  }

  static assertPending(negotiation) {
    if (negotiation.status !== 'pending') throw new LienNegotiationNotPendingError();
  }

  static computeSettlementPercent(originalAmount, finalAmount) {
    const original = toPositiveAmount(originalAmount, 'originalAmount');
    const finalNum = toPositiveAmount(finalAmount, 'finalAmount');
    if (finalNum > original) {
      throw new InvalidLienNegotiationAmountError('finalAmount cannot exceed originalAmount');
    }
    return Number(((finalNum / original) * 100).toFixed(2));
  }

  static assertSettlementAllowed({ originalAmount, finalAmount, minSettlementPercent }) {
    const settlementPercent = LienNegotiationEntity.computeSettlementPercent(originalAmount, finalAmount);
    const threshold = Number.isFinite(Number(minSettlementPercent))
      ? Number(minSettlementPercent)
      : DEFAULT_MIN_SETTLEMENT_PERCENT;
    if (settlementPercent < threshold) {
      throw new LienSettlementBelowThresholdError({
        settlementPercent,
        minSettlementPercent: threshold
      });
    }
    return settlementPercent;
  }

  static buildCreateData({ organizationId, caseId, originalAmount, proposedAmount, notes, createdBy }) {
    const original = toPositiveAmount(originalAmount, 'originalAmount');
    const proposed =
      proposedAmount === undefined || proposedAmount === null
        ? null
        : toPositiveAmount(proposedAmount, 'proposedAmount');
    if (proposed !== null && proposed > original) {
      throw new InvalidLienNegotiationAmountError('proposedAmount cannot exceed originalAmount');
    }
    return {
      organizationId,
      caseId,
      status: 'pending',
      originalAmount: original,
      proposedAmount: proposed,
      notes: notes ?? null,
      createdBy
    };
  }

  static buildUpdateData({ proposedAmount, notes, originalAmount, currentOriginalAmount, currentProposedAmount }) {
    const data = {};
    if (originalAmount !== undefined) {
      data.originalAmount = toPositiveAmount(originalAmount, 'originalAmount');
    }
    if (proposedAmount !== undefined) {
      if (proposedAmount === null) {
        data.proposedAmount = null;
      } else {
        const proposed = toPositiveAmount(proposedAmount, 'proposedAmount');
        const baseOriginal = data.originalAmount ?? Number(currentOriginalAmount);
        if (Number.isFinite(baseOriginal) && proposed > baseOriginal) {
          throw new InvalidLienNegotiationAmountError('proposedAmount cannot exceed originalAmount');
        }
        data.proposedAmount = proposed;
      }
    }

    if (
      data.originalAmount !== undefined &&
      data.proposedAmount === undefined &&
      currentProposedAmount !== null &&
      currentProposedAmount !== undefined
    ) {
      const currentProposed = Number(currentProposedAmount);
      if (Number.isFinite(currentProposed) && currentProposed > data.originalAmount) {
        throw new InvalidLienNegotiationAmountError('originalAmount cannot be lower than existing proposedAmount');
      }
    }

    if (notes !== undefined) data.notes = notes;
    return data;
  }

  static buildApproveData({ originalAmount, finalAmount, minSettlementPercent, approvedBy }) {
    const settlementPercent = LienNegotiationEntity.assertSettlementAllowed({
      originalAmount,
      finalAmount,
      minSettlementPercent
    });
    return {
      data: {
        status: 'approved',
        finalAmount: Number(finalAmount),
        approvedBy,
        approvedAt: new Date()
      },
      settlementPercent
    };
  }
}
