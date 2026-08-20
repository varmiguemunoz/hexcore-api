import { describe, it, expect, vi } from 'vitest';
import { GetOrgOwnerEmailQuery } from '../get-org-owner-email.query.js';

describe('GetOrgOwnerEmailQuery', () => {
  it('delegates to commRepo.getOrgOwnerEmail with the organizationId', async () => {
    const commRepo = { getOrgOwnerEmail: vi.fn().mockResolvedValue('owner@example.com') };
    const query = new GetOrgOwnerEmailQuery({ commRepo });

    const result = await query.execute({ organizationId: 10 });

    expect(commRepo.getOrgOwnerEmail).toHaveBeenCalledWith({ organizationId: 10 });
    expect(result).toBe('owner@example.com');
  });

  it('returns whatever the repo returns when no owner is found', async () => {
    const commRepo = { getOrgOwnerEmail: vi.fn().mockResolvedValue(null) };
    const query = new GetOrgOwnerEmailQuery({ commRepo });

    const result = await query.execute({ organizationId: 99 });

    expect(result).toBeNull();
  });
});
