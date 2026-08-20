import { describe, expect, it, vi } from 'vitest';
import { ConvertLeadToCaseCommand } from '../convert-lead-to-case.command.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

describe('ConvertLeadToCaseCommand', () => {
  it('usa repos especializados para attorney lookup, numeración y activity logging', async () => {
    const leadRepo = {
      findLeadWithPatient: vi.fn().mockResolvedValue({
        id: 1,
        patientId: 10,
        statusId: 3,
        assignedTo: 22,
        leadSource: 'Referral',
        referralSource: 'Clinic',
        referralContactId: 9
      }),
      findLeadStatusById: vi.fn().mockResolvedValue({ code: 'qualified_ready_convert' }),
      findLeadStatusByCode: vi.fn().mockResolvedValue({ id: 5, code: 'converted' }),
      updateLead: vi.fn().mockResolvedValue([1])
    };
    const leadContactRepo = {
      findAttorneyContact: vi.fn().mockResolvedValue({
        id: 50,
        companyName: 'Law Firm',
        contactPersonName: 'Jane Lawyer'
      })
    };
    const leadCaseSupportRepo = {
      generateCaseNumber: vi.fn().mockResolvedValue('CASE-2026-0001'),
      findCaseStatusByCode: vi.fn().mockResolvedValue({ id: 1, code: 'new_case' }),
      createCase: vi.fn().mockResolvedValue({
        id: 200,
        caseNumber: 'CASE-2026-0001',
        title: 'My Case',
        status: 'open',
        createdAt: '2026-01-01'
      })
    };
    const leadActivityRepo = {
      logActivity: vi.fn().mockResolvedValue({})
    };
    const eventBus = { publish: vi.fn().mockResolvedValue(undefined) };

    const cmd = new ConvertLeadToCaseCommand({
      leadRepo,
      leadContactRepo,
      leadCaseSupportRepo,
      leadActivityRepo,
      unitOfWork: fakeUnitOfWork,
      eventBus
    });

    await cmd.execute({
      leadId: 1,
      organizationId: 1,
      convertedBy: 5,
      caseTitle: 'My Case',
      caseType: 'auto_accident',
      incidentDate: '2026-01-01',
      incidentDescription: 'desc',
      assignedAttorney: 50
    });

    expect(leadCaseSupportRepo.generateCaseNumber).toHaveBeenCalledWith(1);
    expect(leadCaseSupportRepo.createCase).toHaveBeenCalledOnce();
    expect(leadActivityRepo.logActivity).toHaveBeenCalledTimes(2);
  });
});
