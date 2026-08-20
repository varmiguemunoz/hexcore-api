import { describe, expect, it } from 'vitest';
import { normalizePrismaOptions, unwrapPrismaClient, withPrismaTransaction } from '../prisma-transaction-context.js';

describe('prisma transaction context helpers', () => {
  it('unwraps opaque prisma transaction contexts', () => {
    const raw = { id: 'tx-1' };

    expect(unwrapPrismaClient({ ormTransaction: raw })).toBe(raw);
    expect(unwrapPrismaClient(raw)).toBe(raw);
    expect(unwrapPrismaClient(null)).toBeNull();
  });

  it('normalizes options with transaction', () => {
    const raw = { id: 'tx-2' };

    expect(normalizePrismaOptions({ transaction: { ormTransaction: raw }, where: { id: 1 } })).toEqual({
      transaction: raw,
      where: { id: 1 }
    });
  });

  it('normalizes payload-style args with transaction', () => {
    const raw = { id: 'tx-3' };

    expect(withPrismaTransaction({ transaction: { ormTransaction: raw }, caseId: 10 })).toEqual({
      transaction: raw,
      caseId: 10
    });
  });
});
