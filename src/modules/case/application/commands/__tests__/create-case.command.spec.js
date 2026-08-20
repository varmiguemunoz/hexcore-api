import { describe, it, expect, vi } from 'vitest';
import { CreateCaseCommand } from '../create-case.command.js';
import { ActiveCaseDuplicateError } from '../../../domain/case.errors.js';

const fakeTx = { LOCK: { UPDATE: 'UPDATE' } };
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

function makeCaseRepo(overrides = {}) {
  return {
    findActiveNonArchivedCaseDuplicateByContact: vi.fn().mockResolvedValue(null),
    findCaseStatusByCode: vi.fn().mockResolvedValue({ id: 1, code: 'new_case' }),
    createCase: vi.fn().mockResolvedValue({ id: 100, patientId: 10 }),
    findCaseHierarchyById: vi.fn().mockResolvedValue({ id: 100, caseNumber: 'CASE-2026-0001' }),
    ...overrides
  };
}

function makeCaseWriteSupportRepo(overrides = {}) {
  return {
    generateCaseNumber: vi.fn().mockResolvedValue('CASE-2026-0001'),
    findOrCreatePatient: vi.fn().mockResolvedValue({ id: 10, firstName: 'John', middleName: '', lastName: 'Doe' }),
    resolveLeadId: vi.fn().mockResolvedValue(null),
    ...overrides
  };
}

function makeCaseActivityRepo(overrides = {}) {
  return {
    createActivity: vi.fn().mockResolvedValue({}),
    findActiveReferralContactById: vi.fn().mockResolvedValue(null),
    findActiveUserById: vi.fn().mockResolvedValue(null),
    findActiveClinicById: vi.fn().mockResolvedValue(null),
    ...overrides
  };
}

function makeCaseTreatmentRepo(overrides = {}) {
  return {
    bulkCreateTreatments: vi.fn().mockResolvedValue([]),
    ...overrides
  };
}

function makeEventBus() {
  return { publish: vi.fn().mockResolvedValue(undefined) };
}

const baseInput = {
  organizationId: 1,
  createdBy: 5,
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@example.com',
  title: 'Test Case',
  incidentDate: '2026-01-01',
  incidentType: 'auto_accident'
};

describe('CreateCaseCommand', () => {
  it('happy path — creates case and publishes event', async () => {
    const caseRepo = makeCaseRepo();
    const caseWriteSupportRepo = makeCaseWriteSupportRepo();
    const caseActivityRepo = makeCaseActivityRepo();
    const caseTreatmentRepo = makeCaseTreatmentRepo();
    const eventBus = makeEventBus();

    const cmd = new CreateCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo,
      caseTreatmentRepo,
      unitOfWork: fakeUnitOfWork,
      eventBus
    });
    const result = await cmd.execute(baseInput);

    expect(caseRepo.findActiveNonArchivedCaseDuplicateByContact).toHaveBeenCalledTimes(2);
    expect(caseWriteSupportRepo.generateCaseNumber).toHaveBeenCalledWith(1);
    expect(caseWriteSupportRepo.findOrCreatePatient).toHaveBeenCalledOnce();
    expect(caseRepo.createCase).toHaveBeenCalledOnce();
    expect(caseActivityRepo.createActivity).toHaveBeenCalledOnce();
    expect(eventBus.publish).toHaveBeenCalledWith({
      name: 'case.created',
      payload: { caseId: 100, organizationId: 1 }
    });
    expect(result.case).toBeDefined();
  });

  it('throws ActiveCaseDuplicateError when a duplicate active case exists', async () => {
    const caseRepo = makeCaseRepo({
      findActiveNonArchivedCaseDuplicateByContact: vi.fn().mockResolvedValue({ id: 99 })
    });
    const caseWriteSupportRepo = makeCaseWriteSupportRepo();

    const cmd = new CreateCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      caseTreatmentRepo: makeCaseTreatmentRepo(),
      unitOfWork: fakeUnitOfWork,
      eventBus: makeEventBus()
    });

    await expect(cmd.execute(baseInput)).rejects.toBeInstanceOf(ActiveCaseDuplicateError);
    expect(caseRepo.createCase).not.toHaveBeenCalled();
  });

  it('normalizes patientName into firstName / lastName when no explicit names given', async () => {
    const caseRepo = makeCaseRepo();
    const caseWriteSupportRepo = makeCaseWriteSupportRepo();

    const cmd = new CreateCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      caseTreatmentRepo: makeCaseTreatmentRepo(),
      unitOfWork: fakeUnitOfWork,
      eventBus: makeEventBus()
    });

    await cmd.execute({
      organizationId: 1,
      createdBy: 5,
      patientName: 'Jane Smith',
      email: 'jane@example.com',
      title: 'Test',
      incidentDate: '2026-01-01',
      incidentType: 'slip_fall'
    });

    expect(caseWriteSupportRepo.findOrCreatePatient).toHaveBeenCalledWith(
      expect.objectContaining({
        patientData: expect.objectContaining({ firstName: 'Jane', lastName: 'Smith' })
      })
    );
  });

  it('sanitizes title and notes before persisting', async () => {
    const caseRepo = makeCaseRepo();
    const caseWriteSupportRepo = makeCaseWriteSupportRepo();

    const cmd = new CreateCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      caseTreatmentRepo: makeCaseTreatmentRepo(),
      unitOfWork: fakeUnitOfWork,
      eventBus: makeEventBus()
    });

    await cmd.execute({ ...baseInput, caseDescription: '  Spaced   Desc  ', notes: '  some   notes  ' });

    expect(caseRepo.createCase).toHaveBeenCalledWith(
      expect.objectContaining({ caseDescription: 'Spaced Desc', notes: 'some notes' }),
      expect.anything()
    );
  });

  it('calls bulkCreateTreatments when treatmentProviders are provided', async () => {
    const caseRepo = makeCaseRepo();
    const caseWriteSupportRepo = makeCaseWriteSupportRepo();
    const caseTreatmentRepo = makeCaseTreatmentRepo();

    const cmd = new CreateCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      caseTreatmentRepo,
      unitOfWork: fakeUnitOfWork,
      eventBus: makeEventBus()
    });

    await cmd.execute({
      ...baseInput,
      treatmentProviders: [{ treatmentProvider: 'Dr. Smith', treatmentType: 'chiropractic' }]
    });

    expect(caseTreatmentRepo.bulkCreateTreatments).toHaveBeenCalledOnce();
    expect(caseTreatmentRepo.bulkCreateTreatments).toHaveBeenCalledWith(
      expect.objectContaining({ caseId: 100, patientId: 10 })
    );
  });

  it('skips bulkCreateTreatments when treatmentProviders is empty', async () => {
    const caseTreatmentRepo = makeCaseTreatmentRepo();

    const cmd = new CreateCaseCommand({
      caseRepo: makeCaseRepo(),
      caseWriteSupportRepo: makeCaseWriteSupportRepo(),
      caseActivityRepo: makeCaseActivityRepo(),
      caseTreatmentRepo,
      unitOfWork: fakeUnitOfWork,
      eventBus: makeEventBus()
    });

    await cmd.execute({ ...baseInput, treatmentProviders: [] });

    expect(caseTreatmentRepo.bulkCreateTreatments).not.toHaveBeenCalled();
  });

  it('retries once on P2002 case number conflict then succeeds', async () => {
    const p2002 = Object.assign(new Error('Unique constraint'), {
      code: 'P2002',
      meta: { target: ['organizationId', 'caseNumber'] }
    });

    let calls = 0;
    const retryingUnitOfWork = {
      run: async (fn) => {
        calls++;
        if (calls === 1) throw p2002;
        return fn(fakeTx);
      }
    };

    const cmd = new CreateCaseCommand({
      caseRepo: makeCaseRepo(),
      caseWriteSupportRepo: makeCaseWriteSupportRepo(),
      caseActivityRepo: makeCaseActivityRepo(),
      caseTreatmentRepo: makeCaseTreatmentRepo(),
      unitOfWork: retryingUnitOfWork,
      eventBus: makeEventBus()
    });

    const result = await cmd.execute(baseInput);
    expect(calls).toBe(2);
    expect(result.case).toBeDefined();
  });

  it('does not retry on non-P2002 errors', async () => {
    const genericError = new Error('Some DB error');
    let calls = 0;
    const failingUnitOfWork = {
      run: async () => {
        calls++;
        throw genericError;
      }
    };

    const cmd = new CreateCaseCommand({
      caseRepo: makeCaseRepo(),
      caseWriteSupportRepo: makeCaseWriteSupportRepo(),
      caseActivityRepo: makeCaseActivityRepo(),
      caseTreatmentRepo: makeCaseTreatmentRepo(),
      unitOfWork: failingUnitOfWork,
      eventBus: makeEventBus()
    });

    await expect(cmd.execute(baseInput)).rejects.toBe(genericError);
    expect(calls).toBe(1);
  });
});
