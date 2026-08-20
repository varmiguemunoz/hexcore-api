import { describe, expect, it, vi } from 'vitest';
import { GetLeadSourcesQuery } from '../get-lead-sources.query.js';

describe('GetLeadSourcesQuery', () => {
  it('resuelve admin account desde leadActivityRepo cuando es el primer lead', async () => {
    const leadRepo = {
      countLeads: vi.fn().mockResolvedValue(0)
    };
    const leadActivityRepo = {
      findOrganization: vi.fn().mockResolvedValue({ ownerId: 7 }),
      findUserById: vi.fn().mockResolvedValue({
        id: 7,
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.com',
        role: 'admin',
        department: 'ops'
      })
    };

    const query = new GetLeadSourcesQuery({ leadRepo, leadActivityRepo });
    const result = await query.execute({ organizationId: 1 });

    expect(result.isFirstLead).toBe(true);
    expect(leadActivityRepo.findOrganization).toHaveBeenCalledWith(1);
    expect(leadActivityRepo.findUserById).toHaveBeenCalledWith(7);
    expect(result.adminAccount).toEqual({
      id: 7,
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'admin',
      department: 'ops'
    });
  });
});
