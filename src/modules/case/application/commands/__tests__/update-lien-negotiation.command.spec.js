import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UpdateLienNegotiationCommand } from '../update-lien-negotiation.command.js';
import {
  LienNegotiationNotFoundError,
  LienNegotiationNotPendingError,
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
      notes: 'initial',
      caseId: 1,
      organizationId: 1
    }),
    updatePendingNegotiation: vi.fn().mockImplementation(({ data }) =>
      Promise.resolve({
        id: 10,
        status: 'pending',
        originalAmount: data.originalAmount ?? 10000,
        proposedAmount: data.proposedAmount ?? 8000,
        notes: data.notes ?? 'initial',
        caseId: 1,
        organizationId: 1
      })
    ),
    ...overrides
  };
}

const caseActivityRepo = { createActivity: vi.fn().mockResolvedValue({}) };

describe('UpdateLienNegotiationCommand', () => {
  beforeEach(() => vi.clearAllMocks());

  it('updates pending negotiation fields and logs activity', async () => {
    const repo = makeRepo();
    const cmd = new UpdateLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({
      caseId: 1,
      organizationId: 1,
      negotiationId: 10,
      proposedAmount: 7000,
      notes: 'updated',
      updatedBy: 7
    });

    expect(result.proposedAmount).toBe(7000);
    expect(repo.updatePendingNegotiation).toHaveBeenCalledWith(
      expect.objectContaining({
        negotiationId: 10,
        caseId: 1,
        organizationId: 1,
        data: { proposedAmount: 7000, notes: 'updated' }
      }),
      { transaction: fakeTx }
    );
    expect(caseActivityRepo.createActivity).toHaveBeenCalledOnce();
  });

  it('returns existing record without DB write when patch is empty', async () => {
    const repo = makeRepo();
    const cmd = new UpdateLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await cmd.execute({ caseId: 1, organizationId: 1, negotiationId: 10, updatedBy: 7 });

    expect(repo.updatePendingNegotiation).not.toHaveBeenCalled();
    expect(caseActivityRepo.createActivity).not.toHaveBeenCalled();
  });

  it('rejects lowering originalAmount below the persisted proposedAmount', async () => {
    const repo = makeRepo();
    const cmd = new UpdateLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({
        caseId: 1,
        organizationId: 1,
        negotiationId: 10,
        originalAmount: 5000,
        updatedBy: 7
      })
    ).rejects.toThrow(InvalidLienNegotiationAmountError);

    expect(repo.updatePendingNegotiation).not.toHaveBeenCalled();
    expect(caseActivityRepo.createActivity).not.toHaveBeenCalled();
  });

  it('throws NotPending when guarded update affects 0 rows (concurrent approve)', async () => {
    const repo = makeRepo({ updatePendingNegotiation: vi.fn().mockResolvedValue(null) });
    const cmd = new UpdateLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({
        caseId: 1,
        organizationId: 1,
        negotiationId: 10,
        proposedAmount: 7000,
        updatedBy: 7
      })
    ).rejects.toThrow(LienNegotiationNotPendingError);

    expect(caseActivityRepo.createActivity).not.toHaveBeenCalled();
  });

  it('refuses non-pending negotiations up front', async () => {
    const repo = makeRepo({
      findNegotiationById: vi.fn().mockResolvedValue({
        id: 10,
        status: 'approved',
        originalAmount: 10000,
        proposedAmount: 8000,
        caseId: 1,
        organizationId: 1
      })
    });
    const cmd = new UpdateLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({ caseId: 1, organizationId: 1, negotiationId: 10, proposedAmount: 7000, updatedBy: 7 })
    ).rejects.toThrow(LienNegotiationNotPendingError);
  });

  it('throws when the negotiation does not exist', async () => {
    const repo = makeRepo({ findNegotiationById: vi.fn().mockResolvedValue(null) });
    const cmd = new UpdateLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({ caseId: 1, organizationId: 1, negotiationId: 999, proposedAmount: 7000, updatedBy: 7 })
    ).rejects.toThrow(LienNegotiationNotFoundError);
  });

  it('throws when the case does not exist', async () => {
    const repo = makeRepo({ findCaseById: vi.fn().mockResolvedValue(null) });
    const cmd = new UpdateLienNegotiationCommand({
      lienNegotiationRepo: repo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({ caseId: 99, organizationId: 1, negotiationId: 10, proposedAmount: 7000, updatedBy: 7 })
    ).rejects.toThrow(CaseNotFoundError);
  });
});
