import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UploadCaseCommand } from '../upload-case.command.js';

// ── CSV utils mock ───────────────────────────────────────────────────────────
vi.mock('../../utils/csv-import.utils.js', () => {
  class CsvImportValidationError extends Error {
    constructor(message) {
      super(message);
      this.name = 'CsvImportValidationError';
    }
  }

  return {
    CsvImportValidationError,
    parseCsvFile: vi.fn(),
    findUnknownHeaders: vi.fn().mockReturnValue([]),
    rowToObject: vi.fn((headers, cells) => Object.fromEntries(headers.map((h, i) => [h, cells[i]]))),
    resolveAliases: vi.fn((row) => row),
    validateRequiredFields: vi.fn().mockReturnValue([]),
    toNullableDateOnly: vi.fn((v) => (v ? v : null)),
    toNullableDecimal: vi.fn((v) => (v ? parseFloat(v) : null)),
    toNullableInt: vi.fn((v) => (v !== '' && v != null ? parseInt(v, 10) : null)),
    buildSummary: vi.fn((args) => args)
  };
});

import {
  parseCsvFile,
  findUnknownHeaders,
  validateRequiredFields,
  toNullableDateOnly
} from '../../utils/csv-import.utils.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

const HEADERS = ['title', 'incidentDate', 'incidentType', 'email', 'firstName', 'lastName', 'status'];

function makeParsedCsv(rows = []) {
  return { headers: HEADERS, rows };
}

function makeRow(cells, rowNumber = 1) {
  return { cells, rowNumber };
}

function makeCaseRepo(overrides = {}) {
  return {
    createCase: vi.fn().mockResolvedValue({ id: 100, caseNumber: 'CASE-2026-0001' }),
    findCaseStatusByCode: vi.fn().mockResolvedValue(null),
    ...overrides
  };
}

function makeCaseWriteSupportRepo(overrides = {}) {
  return {
    findCaseForUpsert: vi.fn().mockResolvedValue(null),
    findOrCreatePatient: vi.fn().mockResolvedValue({ record: { id: 10 }, isNew: true }),
    generateCaseNumber: vi.fn().mockResolvedValue('CASE-2026-0001'),
    resolveLeadId: vi.fn().mockResolvedValue(null),
    updateCase: vi.fn().mockResolvedValue({}),
    ...overrides
  };
}

function makeCaseActivityRepo(overrides = {}) {
  return {
    createActivity: vi.fn().mockResolvedValue({}),
    createContact: vi.fn().mockResolvedValue({}),
    findActiveUserByEmail: vi.fn().mockResolvedValue(null),
    findActiveUserById: vi.fn().mockResolvedValue(null),
    findOrganizationUserByID: vi.fn().mockResolvedValue(null),
    findActivePartnerByEmail: vi.fn().mockResolvedValue(null),
    findActivePartnerContactByPartnerId: vi.fn().mockResolvedValue(null),
    ...overrides
  };
}

const validCells = ['Test Case', '2026-01-15', 'auto_accident', 'patient@example.com', 'John', 'Doe', ''];

// ── Tests ────────────────────────────────────────────────────────────────────

describe('UploadCaseCommand', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findUnknownHeaders.mockReturnValue([]);
    validateRequiredFields.mockReturnValue([]);
    toNullableDateOnly.mockImplementation((v) => (v ? v : null));
  });

  it('creates a case for a valid CSV row', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));

    const caseRepo = makeCaseRepo();
    const caseWriteSupportRepo = makeCaseWriteSupportRepo();
    const cmd = new UploadCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(caseRepo.createCase).toHaveBeenCalledOnce();
    expect(result.summary.created).toBe(1);
    expect(result.errors).toBeUndefined();
  });

  it('skips row and records error when required fields are missing', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));
    validateRequiredFields.mockReturnValue([
      { row: 1, field: 'email', code: 'REQUIRED', message: 'email is required' }
    ]);

    const caseRepo = makeCaseRepo();
    const caseWriteSupportRepo = makeCaseWriteSupportRepo();
    const cmd = new UploadCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(caseRepo.createCase).not.toHaveBeenCalled();
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].code).toBe('REQUIRED');
  });

  it('rejects a row when incidentDate is not a valid date', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));
    toNullableDateOnly.mockReturnValue(null);

    const caseRepo = makeCaseRepo();
    const caseWriteSupportRepo = makeCaseWriteSupportRepo();
    const cmd = new UploadCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(caseRepo.createCase).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'INVALID_DATE')).toBe(true);
  });

  it('rejects a row with an invalid status value', async () => {
    const cells = [
      'Test Case',
      '2026-01-15',
      'auto_accident',
      'patient@example.com',
      'John',
      'Doe',
      'not_a_real_status'
    ];
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(cells)]));

    const caseRepo = makeCaseRepo();
    const caseWriteSupportRepo = makeCaseWriteSupportRepo();
    const cmd = new UploadCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(caseRepo.createCase).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'INVALID_ENUM_VALUE')).toBe(true);
  });

  it('records DUPLICATE_EMAIL_IN_FILE for the second row with the same email', async () => {
    const row1 = makeRow(['Case 1', '2026-01-15', 'auto_accident', 'dup@example.com', 'John', 'Doe', ''], 1);
    const row2 = makeRow(['Case 2', '2026-01-16', 'slip_fall', 'dup@example.com', 'Jane', 'Smith', ''], 2);
    parseCsvFile.mockResolvedValue(makeParsedCsv([row1, row2]));

    const caseRepo = makeCaseRepo();
    const caseWriteSupportRepo = makeCaseWriteSupportRepo();
    const cmd = new UploadCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(caseRepo.createCase).toHaveBeenCalledOnce();
    expect(result.errors.some((e) => e.code === 'DUPLICATE_EMAIL_IN_FILE')).toBe(true);
  });

  it('updates an existing case via repository updateCase (not instance.update)', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));

    const existingCase = {
      id: 55,
      caseNumber: 'CASE-2026-0001',
      patientId: 10
    };
    const caseRepo = makeCaseRepo();
    const caseWriteSupportRepo = makeCaseWriteSupportRepo({
      findCaseForUpsert: vi.fn().mockResolvedValue(existingCase)
    });
    const cmd = new UploadCaseCommand({
      caseRepo,
      caseWriteSupportRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(caseWriteSupportRepo.updateCase).toHaveBeenCalledOnce();
    expect(caseWriteSupportRepo.updateCase).toHaveBeenCalledWith(existingCase, expect.any(Object), {
      transaction: fakeTx
    });
    expect(caseRepo.createCase).not.toHaveBeenCalled();
    expect(result.summary.updated).toBe(1);
  });
});
