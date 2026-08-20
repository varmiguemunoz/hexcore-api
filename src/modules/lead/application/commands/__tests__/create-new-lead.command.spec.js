import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CreateNewLeadCommand } from '../create-new-lead.command.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

function makeLeadRepo(overrides = {}) {
  return {
    findPatientByEmail: vi.fn().mockResolvedValue(null),
    createPatient: vi.fn().mockResolvedValue({
      id: 10,
      firstName: 'John',
      middleName: null,
      lastName: 'Doe',
      email: 'john@example.com'
    }),
    findActiveLeadDuplicateByContact: vi.fn().mockResolvedValue(null),
    createLead: vi.fn().mockResolvedValue({
      id: 100,
      leadSource: 'Referral',
      referralSource: 'Clinic',
      status: 'new_lead'
    }),
    ...overrides
  };
}

describe('CreateNewLeadCommand', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('usa repos separados para numeración, contactos y activity logging', async () => {
    const leadRepo = makeLeadRepo();
    const leadContactRepo = {
      createContact: vi.fn().mockResolvedValue({ id: 20 })
    };
    const leadCaseSupportRepo = {
      countCasesInYear: vi.fn().mockResolvedValue(0)
    };
    const leadActivityRepo = {
      logActivity: vi.fn().mockResolvedValue({})
    };
    const leadValidationService = {
      validateReferences: vi.fn().mockResolvedValue({ referralContactId: 7 })
    };
    const eventBus = { publish: vi.fn().mockResolvedValue(undefined) };

    const cmd = new CreateNewLeadCommand({
      leadRepo,
      leadContactRepo,
      leadCaseSupportRepo,
      leadActivityRepo,
      unitOfWork: fakeUnitOfWork,
      eventBus,
      leadValidationService
    });

    await cmd.execute({
      organizationId: 1,
      createdBy: 5,
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      phone: '123',
      leadSource: 'Referral'
    });

    expect(leadCaseSupportRepo.countCasesInYear).toHaveBeenCalledWith(1, new Date().getFullYear());
    expect(leadContactRepo.createContact).toHaveBeenCalledOnce();
    expect(leadActivityRepo.logActivity).toHaveBeenCalledOnce();
    expect(leadRepo.createLead).toHaveBeenCalledOnce();
  });
});
