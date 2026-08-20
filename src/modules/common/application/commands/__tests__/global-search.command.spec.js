import { describe, expect, it, vi } from 'vitest';
import { GlobalSearchCommand } from '../global-search.command.js';
import { ClinicLocationNotFoundError } from '../../../../scheduling/domain/scheduling.errors.js';

function makeCommand(overrides = {}) {
  return new GlobalSearchCommand({
    searchRepo: {
      searchLeads: vi.fn().mockResolvedValue([]),
      searchCases: vi.fn().mockResolvedValue([]),
      searchPartners: vi.fn().mockResolvedValue([]),
      searchClinics: vi.fn().mockResolvedValue([]),
      searchLocations: vi.fn().mockResolvedValue([])
    },
    commonRepo: {
      findClinicLocationById: vi.fn().mockResolvedValue(null)
    },
    getLeadHierarchyByIdQuery: {
      execute: vi.fn().mockResolvedValue({ leadInformation: { id: 1 } })
    },
    getCaseHierarchyQuery: {
      execute: vi.fn().mockResolvedValue({ caseInformation: { id: 2 } })
    },
    getPartnerHierarchyByIdQuery: {
      execute: vi.fn().mockResolvedValue({ partner: { id: 3 } })
    },
    getClinicByIdQuery: {
      execute: vi.fn().mockResolvedValue({ clinic: { id: 4 } })
    },
    ...overrides
  });
}

describe('GlobalSearchCommand', () => {
  it('uses query dependencies for full lead/case/partner/clinic records', async () => {
    const getLeadHierarchyByIdQuery = { execute: vi.fn().mockResolvedValue({ leadInformation: { id: 1 } }) };
    const getCaseHierarchyQuery = { execute: vi.fn().mockResolvedValue({ caseInformation: { id: 2 } }) };
    const getPartnerHierarchyByIdQuery = { execute: vi.fn().mockResolvedValue({ partner: { id: 3 } }) };
    const getClinicByIdQuery = { execute: vi.fn().mockResolvedValue({ clinic: { id: 4 } }) };

    const command = makeCommand({
      getLeadHierarchyByIdQuery,
      getCaseHierarchyQuery,
      getPartnerHierarchyByIdQuery,
      getClinicByIdQuery
    });

    await command.execute({
      organizationId: 10,
      permissions: ['view_leads'],
      include: 'full',
      recordType: 'lead',
      recordId: 1
    });
    await command.execute({
      organizationId: 10,
      permissions: ['view_cases'],
      include: 'full',
      recordType: 'case',
      recordId: 2
    });
    await command.execute({
      organizationId: 10,
      permissions: ['view_partners'],
      include: 'full',
      recordType: 'partner',
      recordId: 3
    });
    await command.execute({
      organizationId: 10,
      permissions: ['view_clinics'],
      include: 'full',
      recordType: 'clinic',
      recordId: 4
    });

    expect(getLeadHierarchyByIdQuery.execute).toHaveBeenCalledWith({ leadId: 1, organizationId: 10 });
    expect(getCaseHierarchyQuery.execute).toHaveBeenCalledWith({ caseId: 2, organizationId: 10 });
    expect(getPartnerHierarchyByIdQuery.execute).toHaveBeenCalledWith({ partnerId: 3, organizationId: 10 });
    expect(getClinicByIdQuery.execute).toHaveBeenCalledWith({ clinicId: 4, organizationId: 10 });
  });

  it('uses commonRepo to resolve location full records', async () => {
    const commonRepo = {
      findClinicLocationById: vi.fn().mockResolvedValue({
        get: vi.fn().mockReturnValue({ id: 9, name: 'North' })
      })
    };
    const command = makeCommand({ commonRepo });

    const result = await command.execute({
      organizationId: 10,
      permissions: ['view_clinics'],
      include: 'full',
      recordType: 'location',
      recordId: 9
    });

    expect(commonRepo.findClinicLocationById).toHaveBeenCalledWith({
      clinicLocationId: 9,
      organizationId: 10
    });
    expect(result.record.clinicLocation).toEqual({ id: 9, name: 'North' });
  });

  it('throws when location does not exist', async () => {
    const command = makeCommand();

    await expect(
      command.execute({
        organizationId: 10,
        permissions: ['view_clinics'],
        include: 'full',
        recordType: 'location',
        recordId: 9
      })
    ).rejects.toBeInstanceOf(ClinicLocationNotFoundError);
  });
});
