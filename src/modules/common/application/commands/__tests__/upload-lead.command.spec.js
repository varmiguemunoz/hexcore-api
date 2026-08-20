import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UploadLeadCommand } from '../upload-lead.command.js';

// ── CSV utils mock ───────────────────────────────────────────────────────────
vi.mock('../../utils/csv-import.utils.js', () => {
  class CsvImportValidationError extends Error {
    constructor(errors, summary) {
      super('CsvImportValidationError');
      this.name = 'CsvImportValidationError';
      this.errors = errors;
      this.summary = summary;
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

const HEADERS = ['firstName', 'lastName', 'email', 'dateOfBirth', 'status', 'leadSource', 'assignedTo'];

function makeParsedCsv(rows = []) {
  return { headers: HEADERS, rows };
}

function makeRow(cells, rowNumber = 1) {
  return { cells, rowNumber };
}

function makeLeadRepo(overrides = {}) {
  return {
    findPatientByEmail: vi.fn().mockResolvedValue(null),
    createPatient: vi.fn().mockResolvedValue({ id: 10 }),
    updatePatient: vi.fn().mockResolvedValue(1),
    findLeadStatusByCode: vi.fn().mockResolvedValue(null),
    findExistingLead: vi.fn().mockResolvedValue(null),
    createLead: vi.fn().mockResolvedValue({ id: 100 }),
    updateLead: vi.fn().mockResolvedValue(1),
    ...overrides
  };
}

function makeLeadContactRepo(overrides = {}) {
  return {
    createContact: vi.fn().mockResolvedValue({}),
    ...overrides
  };
}

function makeCaseActivityRepo(overrides = {}) {
  return {
    findActiveUserByEmail: vi.fn().mockResolvedValue(null),
    findActiveUserById: vi.fn().mockResolvedValue(null),
    findOrganizationUserByID: vi.fn().mockResolvedValue(null),
    ...overrides
  };
}

const validCells = ['John', 'Doe', 'patient@example.com', '1990-05-15', 'new_lead', 'Referral', ''];

// ── Tests ────────────────────────────────────────────────────────────────────

describe('UploadLeadCommand', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findUnknownHeaders.mockReturnValue([]);
    validateRequiredFields.mockReturnValue([]);
    toNullableDateOnly.mockImplementation((v) => (v ? v : null));
  });

  it('creates a lead for a valid CSV row', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));

    const leadRepo = makeLeadRepo();
    const leadContactRepo = makeLeadContactRepo();
    const cmd = new UploadLeadCommand({
      leadRepo,
      leadContactRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(leadRepo.createLead).toHaveBeenCalledOnce();
    expect(result.summary.created).toBe(1);
  });

  it('skips row and records error when required fields are missing', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));
    validateRequiredFields.mockReturnValue([
      { row: 1, field: 'email', code: 'REQUIRED', message: 'email is required' }
    ]);

    const leadRepo = makeLeadRepo();
    const leadContactRepo = makeLeadContactRepo();
    const cmd = new UploadLeadCommand({
      leadRepo,
      leadContactRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(leadRepo.createLead).not.toHaveBeenCalled();
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].code).toBe('REQUIRED');
  });

  it('rejects a row when dateOfBirth is not a valid date', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));
    toNullableDateOnly.mockReturnValue(null);

    const leadRepo = makeLeadRepo();
    const leadContactRepo = makeLeadContactRepo();
    const cmd = new UploadLeadCommand({
      leadRepo,
      leadContactRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(leadRepo.createLead).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'INVALID_DATE')).toBe(true);
  });

  it('rejects a row with an invalid status value', async () => {
    const cells = ['John', 'Doe', 'patient@example.com', '1990-05-15', 'not_a_real_status', 'Referral', ''];
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(cells)]));

    const leadRepo = makeLeadRepo();
    const leadContactRepo = makeLeadContactRepo();
    const cmd = new UploadLeadCommand({
      leadRepo,
      leadContactRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(leadRepo.createLead).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'INVALID_ENUM_VALUE')).toBe(true);
  });

  it('rejects a row with an invalid leadSource value', async () => {
    const cells = ['John', 'Doe', 'patient@example.com', '1990-05-15', 'new_lead', 'NotASource', ''];
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(cells)]));

    const leadRepo = makeLeadRepo();
    const leadContactRepo = makeLeadContactRepo();
    const cmd = new UploadLeadCommand({
      leadRepo,
      leadContactRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(leadRepo.createLead).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'INVALID_ENUM_VALUE')).toBe(true);
  });

  it('records INVALID_ASSIGNEE when assignedTo email does not exist', async () => {
    const cells = ['John', 'Doe', 'patient@example.com', '1990-05-15', 'new_lead', 'Referral', 'missing@example.com'];
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(cells)]));

    const leadRepo = makeLeadRepo();
    const caseActivityRepo = makeCaseActivityRepo({
      findActiveUserByEmail: vi.fn().mockResolvedValue(null)
    });
    const leadContactRepo = makeLeadContactRepo();
    const cmd = new UploadLeadCommand({
      leadRepo,
      leadContactRepo,
      caseActivityRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(leadRepo.createLead).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'INVALID_ASSIGNEE')).toBe(true);
  });

  it('updates existing lead when findExistingLead returns a match', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));

    const existingLead = { id: 55 };
    const leadRepo = makeLeadRepo({ findExistingLead: vi.fn().mockResolvedValue(existingLead) });
    const leadContactRepo = makeLeadContactRepo();
    const cmd = new UploadLeadCommand({
      leadRepo,
      leadContactRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(leadRepo.updateLead).toHaveBeenCalledOnce();
    expect(leadRepo.createLead).not.toHaveBeenCalled();
    expect(result.summary.updated).toBe(1);
  });
});
