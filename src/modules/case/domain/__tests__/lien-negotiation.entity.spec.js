import { describe, expect, it } from 'vitest';
import { LienNegotiationEntity } from '../lien-negotiation.entity.js';
import {
  LienNegotiationNotFoundError,
  LienNegotiationNotPendingError,
  LienSettlementBelowThresholdError,
  InvalidLienNegotiationAmountError
} from '../lien-negotiation.errors.js';
import { CaseNotFoundError } from '../case.errors.js';

describe('LienNegotiationEntity', () => {
  describe('assertCaseExists', () => {
    it('passes for a case record', () => {
      expect(() => LienNegotiationEntity.assertCaseExists({ id: 1 })).not.toThrow();
    });

    it('throws CaseNotFoundError when case is missing', () => {
      expect(() => LienNegotiationEntity.assertCaseExists(null)).toThrow(CaseNotFoundError);
      expect(() => LienNegotiationEntity.assertCaseExists(undefined)).toThrow(CaseNotFoundError);
    });
  });

  describe('assertExists', () => {
    it('passes for a record', () => {
      expect(() => LienNegotiationEntity.assertExists({ id: 1 })).not.toThrow();
    });

    it('throws when record is missing', () => {
      expect(() => LienNegotiationEntity.assertExists(null)).toThrow(LienNegotiationNotFoundError);
    });
  });

  describe('assertPending', () => {
    it('passes for pending status', () => {
      expect(() => LienNegotiationEntity.assertPending({ status: 'pending' })).not.toThrow();
    });

    it('throws for approved status', () => {
      expect(() => LienNegotiationEntity.assertPending({ status: 'approved' })).toThrow(LienNegotiationNotPendingError);
    });
  });

  describe('computeSettlementPercent', () => {
    it('rounds to two decimals', () => {
      expect(LienNegotiationEntity.computeSettlementPercent(10000, 6543)).toBe(65.43);
    });

    it('throws when final exceeds original', () => {
      expect(() => LienNegotiationEntity.computeSettlementPercent(1000, 1500)).toThrow(
        InvalidLienNegotiationAmountError
      );
    });

    it('throws when amounts are not positive', () => {
      expect(() => LienNegotiationEntity.computeSettlementPercent(0, 100)).toThrow(InvalidLienNegotiationAmountError);
      expect(() => LienNegotiationEntity.computeSettlementPercent(100, 0)).toThrow(InvalidLienNegotiationAmountError);
    });
  });

  describe('assertSettlementAllowed', () => {
    it('returns the settlement percent when at or above threshold', () => {
      const result = LienNegotiationEntity.assertSettlementAllowed({
        originalAmount: 10000,
        finalAmount: 7000,
        minSettlementPercent: 60
      });
      expect(result).toBe(70);
    });

    it('throws when settlement falls below threshold', () => {
      expect(() =>
        LienNegotiationEntity.assertSettlementAllowed({
          originalAmount: 10000,
          finalAmount: 5000,
          minSettlementPercent: 60
        })
      ).toThrow(LienSettlementBelowThresholdError);
    });

    it('falls back to default 60% when org config is missing', () => {
      expect(() =>
        LienNegotiationEntity.assertSettlementAllowed({
          originalAmount: 10000,
          finalAmount: 5000,
          minSettlementPercent: undefined
        })
      ).toThrow(LienSettlementBelowThresholdError);

      expect(
        LienNegotiationEntity.assertSettlementAllowed({
          originalAmount: 10000,
          finalAmount: 6000,
          minSettlementPercent: undefined
        })
      ).toBe(60);
    });
  });

  describe('buildCreateData', () => {
    it('returns sensible defaults', () => {
      const data = LienNegotiationEntity.buildCreateData({
        organizationId: 1,
        caseId: 2,
        originalAmount: 10000,
        proposedAmount: 7000,
        notes: 'first counter',
        createdBy: 9
      });
      expect(data).toMatchObject({
        organizationId: 1,
        caseId: 2,
        status: 'pending',
        originalAmount: 10000,
        proposedAmount: 7000,
        notes: 'first counter',
        createdBy: 9
      });
    });

    it('rejects proposed > original', () => {
      expect(() =>
        LienNegotiationEntity.buildCreateData({
          organizationId: 1,
          caseId: 2,
          originalAmount: 1000,
          proposedAmount: 2000,
          createdBy: 1
        })
      ).toThrow(InvalidLienNegotiationAmountError);
    });
  });

  describe('buildUpdateData', () => {
    it('returns only fields present in the patch', () => {
      const data = LienNegotiationEntity.buildUpdateData({
        proposedAmount: 5000,
        currentOriginalAmount: 10000
      });
      expect(data).toEqual({ proposedAmount: 5000 });
    });

    it('clears proposedAmount when explicitly set to null', () => {
      const data = LienNegotiationEntity.buildUpdateData({
        proposedAmount: null,
        currentOriginalAmount: 10000
      });
      expect(data).toEqual({ proposedAmount: null });
    });

    it('rejects new proposedAmount above the (existing) originalAmount', () => {
      expect(() =>
        LienNegotiationEntity.buildUpdateData({
          proposedAmount: 12000,
          currentOriginalAmount: 10000
        })
      ).toThrow(InvalidLienNegotiationAmountError);
    });

    it('rejects new proposedAmount above the (incoming) originalAmount', () => {
      expect(() =>
        LienNegotiationEntity.buildUpdateData({
          originalAmount: 5000,
          proposedAmount: 7000,
          currentOriginalAmount: 10000
        })
      ).toThrow(InvalidLienNegotiationAmountError);
    });

    it('rejects lowering originalAmount below the existing proposedAmount', () => {
      expect(() =>
        LienNegotiationEntity.buildUpdateData({
          originalAmount: 5000,
          currentOriginalAmount: 10000,
          currentProposedAmount: 8000
        })
      ).toThrow(InvalidLienNegotiationAmountError);
    });

    it('allows lowering originalAmount when no existing proposedAmount is set', () => {
      const data = LienNegotiationEntity.buildUpdateData({
        originalAmount: 5000,
        currentOriginalAmount: 10000,
        currentProposedAmount: null
      });
      expect(data).toEqual({ originalAmount: 5000 });
    });

    it('allows lowering originalAmount when the patch overwrites proposedAmount too', () => {
      const data = LienNegotiationEntity.buildUpdateData({
        originalAmount: 5000,
        proposedAmount: 4000,
        currentOriginalAmount: 10000,
        currentProposedAmount: 8000
      });
      expect(data).toEqual({ originalAmount: 5000, proposedAmount: 4000 });
    });
  });

  describe('buildApproveData', () => {
    it('returns persistable data plus the derived settlement percent', () => {
      const { data, settlementPercent } = LienNegotiationEntity.buildApproveData({
        originalAmount: 10000,
        finalAmount: 8000,
        minSettlementPercent: 60,
        approvedBy: 5
      });

      expect(settlementPercent).toBe(80);
      expect(data.status).toBe('approved');
      expect(data.finalAmount).toBe(8000);
      expect(data.approvedBy).toBe(5);
      expect(data.approvedAt).toBeInstanceOf(Date);
      expect(data).not.toHaveProperty('settlementPercent');
    });
  });
});
