import { describe, expect, it, vi } from 'vitest';
import { CreateCaseCommand } from '../create-case.command.js';
import { UpdateCaseCommand } from '../update-case.command.js';

const fakeTx = { LOCK: { UPDATE: 'UPDATE' } };
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

describe('Case write boundaries', () => {
  it('CreateCaseCommand usa caseWriteSupportRepo para patient/lead/number support', async () => {
    const caseRepo = {
      findActiveNonArchivedCaseDuplicateByContact: vi.fn().mockResolvedValue(null),
      findCaseStatusByCode: vi.fn().mockResolvedValue({ id: 1, code: 'new_case' }),
      createCase: vi.fn().mockResolvedValue({ id: 100 }),
      findCaseHierarchyById: vi.fn().mockResolvedValue({ id: 100, caseNumber: 'CASE-2026-0001' })
    };
    const caseWriteSupportRepo = {
      generateCaseNumber: vi.fn().mockResolvedValue('CASE-2026-0001'),
      findOrCreatePatient: vi.fn().mockResolvedValue({ id: 10, firstName: 'John', middleName: '', lastName: 'Doe' }),
      resolveLeadId: vi.fn().mockResolvedValue(null)
    };
    const caseActivityRepo = { createActivity: vi.fn().mockResolvedValue({}) };
    const caseTreatmentRepo = { bulkCreateTreatments: vi.fn().mockResolvedValue([]) };
    const eventBus = { publish: vi.fn().mockResolvedValue(undefined) };

    const cmd = new CreateCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo,
      caseTreatmentRepo,
      unitOfWork: fakeUnitOfWork,
      eventBus
    });

    await cmd.execute({
      organizationId: 1,
      createdBy: 5,
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      title: 'Case',
      incidentDate: '2026-01-01',
      incidentType: 'auto_accident'
    });

    expect(caseWriteSupportRepo.generateCaseNumber).toHaveBeenCalledOnce();
    expect(caseWriteSupportRepo.findOrCreatePatient).toHaveBeenCalledOnce();
    expect(caseRepo.createCase).toHaveBeenCalledOnce();
  });

  it('UpdateCaseCommand usa caseWriteSupportRepo para patient update y lead linkage', async () => {
    const caseRepo = {
      findCaseById: vi.fn().mockResolvedValue({
        id: 200,
        patientId: 10,
        caseNumber: 'CASE-2026-0001',
        referralContactId: 8
      }),
      updateCase: vi.fn().mockResolvedValue([1]),
      findCaseHierarchyById: vi.fn().mockResolvedValue({ id: 200 })
    };
    const caseWriteSupportRepo = {
      updatePatient: vi.fn().mockResolvedValue([1]),
      resolveLeadId: vi.fn().mockResolvedValue(77),
      updateLeadReferredOutContactId: vi.fn().mockResolvedValue(undefined)
    };
    const caseActivityRepo = { createActivity: vi.fn().mockResolvedValue({}) };
    const caseTreatmentRepo = { upsertTreatments: vi.fn().mockResolvedValue([]) };
    const caseFileRepo = { processAttachments: vi.fn().mockResolvedValue([]) };
    const eventBus = { publish: vi.fn().mockResolvedValue(undefined) };

    const cmd = new UpdateCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo,
      caseTreatmentRepo,
      caseFileRepo,
      unitOfWork: fakeUnitOfWork,
      eventBus
    });

    await cmd.execute({
      caseId: 200,
      organizationId: 1,
      updatedBy: 5,
      firstName: 'Jane',
      originalLeadId: 77,
      referralAgreement: 'yes'
    });

    expect(caseWriteSupportRepo.updatePatient).toHaveBeenCalledOnce();
    expect(caseWriteSupportRepo.resolveLeadId).toHaveBeenCalledWith(1, 77, { transaction: fakeTx });
  });
});
