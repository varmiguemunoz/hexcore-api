import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApproveLienNegotiationCommand } from '../approve-lien-negotiation.command.js';
import {
  LienNegotiationNotFoundError,
  LienNegotiationNotPendingError,
  LienSettlementBelowThresholdError,
  InvalidLienNegotiationAmountError
} from '../../../domain/lien-negotiation.errors.js';
import { CaseNotFoundError } from '../../../domain/case.errors.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

function makeRepo(overrides = {}) {
  return {
    findCaseById: vi.fn().mockResolvedValue({ id: 1, caseNumber: 'C-001', organizationId: 1 }),
    findNegotiationById: vi.fn().mockResolvedValue({
      id: 10,
      status: 'pending',
      originalAmount: 10000,
      proposedAmount: 8000,
      caseId: 1,
      organizationId: 1
    }),
    findOrganizationById: vi.fn().mockResolvedValue({ id: 1, lienMinSettlementPercent: 60 }),
    updatePendingNegotiation: vi.fn().mockImplementation(({ data }) =>
      Promise.resolve({
        id: 10,
        status: data.status,
        originalAmount: 10000,
        finalAmount: data.finalAmount,
        approvedBy: data.approvedBy,
        approvedAt: data.approvedAt
      })
    ),
    ...overrides
  };
}

const caseActivityRepo = { createActivity: vi.fn().mockResolvedValue({}) };

describe('ApproveLienNegotiationCommand', () => {
  beforeEach(() => vi.clearAllMocks());

  it('approves when settlement is exactly at the threshold', async () => {
    const repo = makeRepo();
    const cmd = new ApproveLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({
      caseId: 1,
      organizationId: 1,
      negotiationId: 10,
      finalAmount: 6000,
      approvedBy: 7
    });

    expect(result.status).toBe('approved');
    expect(result.finalAmount).toBe(6000);
    expect(result.settlementPercent).toBe(60);
    expect(caseActivityRepo.createActivity).toHaveBeenCalledOnce();
  });

  it('approves when settlement is well above the threshold', async () => {
    const repo = makeRepo();
    const cmd = new ApproveLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({
      caseId: 1,
      organizationId: 1,
      negotiationId: 10,
      finalAmount: 8500,
      approvedBy: 7
    });

    expect(result.status).toBe('approved');
    expect(result.settlementPercent).toBe(85);
  });

  it('blocks approval when settlement falls below the org guardrail', async () => {
    const repo = makeRepo();
    const cmd = new ApproveLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({ caseId: 1, organizationId: 1, negotiationId: 10, finalAmount: 5000, approvedBy: 7 })
    ).rejects.toThrow(LienSettlementBelowThresholdError);

    expect(repo.updatePendingNegotiation).not.toHaveBeenCalled();
    expect(caseActivityRepo.createActivity).not.toHaveBeenCalled();
  });

  it('honors a custom organization lienMinSettlementPercent', async () => {
    const repo = makeRepo({
      findOrganizationById: vi.fn().mockResolvedValue({ id: 1, lienMinSettlementPercent: 80 })
    });
    const cmd = new ApproveLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({ caseId: 1, organizationId: 1, negotiationId: 10, finalAmount: 7000, approvedBy: 7 })
    ).rejects.toThrow(LienSettlementBelowThresholdError);

    await expect(
      cmd.execute({ caseId: 1, organizationId: 1, negotiationId: 10, finalAmount: 9000, approvedBy: 7 })
    ).resolves.toMatchObject({ status: 'approved', settlementPercent: 90 });
  });

  it('rejects approval if final amount exceeds the original', async () => {
    const repo = makeRepo();
    const cmd = new ApproveLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({ caseId: 1, organizationId: 1, negotiationId: 10, finalAmount: 12000, approvedBy: 7 })
    ).rejects.toThrow(InvalidLienNegotiationAmountError);
  });

  it('refuses non-pending negotiations', async () => {
    const repo = makeRepo({
      findNegotiationById: vi.fn().mockResolvedValue({
        id: 10,
        status: 'approved',
        originalAmount: 10000,
        caseId: 1,
        organizationId: 1
      })
    });
    const cmd = new ApproveLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({ caseId: 1, organizationId: 1, negotiationId: 10, finalAmount: 8000, approvedBy: 7 })
    ).rejects.toThrow(LienNegotiationNotPendingError);
  });

  it('throws when the negotiation does not exist', async () => {
    const repo = makeRepo({ findNegotiationById: vi.fn().mockResolvedValue(null) });
    const cmd = new ApproveLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({ caseId: 1, organizationId: 1, negotiationId: 999, finalAmount: 8000, approvedBy: 7 })
    ).rejects.toThrow(LienNegotiationNotFoundError);
  });

  it('throws NotPending when a concurrent update wins the race (guarded update affects 0 rows)', async () => {
    const repo = makeRepo({ updatePendingNegotiation: vi.fn().mockResolvedValue(null) });
    const cmd = new ApproveLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({ caseId: 1, organizationId: 1, negotiationId: 10, finalAmount: 8000, approvedBy: 7 })
    ).rejects.toThrow(LienNegotiationNotPendingError);

    expect(caseActivityRepo.createActivity).not.toHaveBeenCalled();
  });

  it('throws when the case does not exist', async () => {
    const repo = makeRepo({ findCaseById: vi.fn().mockResolvedValue(null) });
    const cmd = new ApproveLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({ caseId: 99, organizationId: 1, negotiationId: 10, finalAmount: 8000, approvedBy: 7 })
    ).rejects.toThrow(CaseNotFoundError);
  });
});
