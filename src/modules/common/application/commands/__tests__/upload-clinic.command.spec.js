import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UploadClinicCommand } from '../upload-clinic.command.js';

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
    toNullableBool: vi.fn((v) => {
      if (v === '' || v == null) return null;
      return v === 'true' || v === '1';
    }),
    buildSummary: vi.fn((args) => args)
  };
});

import { parseCsvFile, findUnknownHeaders, validateRequiredFields } from '../../utils/csv-import.utils.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

const HEADERS = ['providerName', 'locationName', 'locationType', 'address1', 'city', 'state', 'zip', 'email'];

function makeParsedCsv(rows = []) {
  return { headers: HEADERS, rows };
}

function makeRow(cells, rowNumber = 1) {
  return { cells, rowNumber };
}

function makeClinicRepo(overrides = {}) {
  return {
    findClinicByLocationAndName: vi.fn().mockResolvedValue(null),
    findClinicByEmailIlike: vi.fn().mockResolvedValue(null),
    createClinic: vi.fn().mockResolvedValue({ id: 300 }),
    updateClinic: vi.fn().mockResolvedValue(1),
    createLinkedContact: vi.fn().mockResolvedValue({}),
    updateLinkedContact: vi.fn().mockResolvedValue({}),
    ...overrides
  };
}

const validCells = ['Dr. Smith', 'Main Clinic', 'primary', '123 Main St', 'Miami', 'FL', '33101', ''];

// ── Tests ────────────────────────────────────────────────────────────────────

describe('UploadClinicCommand', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findUnknownHeaders.mockReturnValue([]);
    validateRequiredFields.mockReturnValue([]);
  });

  it('creates a clinic for a valid CSV row', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));

    const clinicRepo = makeClinicRepo();
    const cmd = new UploadClinicCommand({
      clinicRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(clinicRepo.createClinic).toHaveBeenCalledOnce();
    expect(result.summary.created).toBe(1);
  });

  it('rejects row when required fields are missing', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));
    validateRequiredFields.mockReturnValue([
      { row: 1, field: 'providerName', code: 'REQUIRED', message: 'providerName is required' }
    ]);

    const clinicRepo = makeClinicRepo();
    const cmd = new UploadClinicCommand({
      clinicRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(clinicRepo.createClinic).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'REQUIRED')).toBe(true);
  });

  it('rejects row when email already exists (EMAIL_CONFLICT)', async () => {
    const cells = ['Dr. Smith', 'Main Clinic', 'primary', '123 Main St', 'Miami', 'FL', '33101', 'existing@clinic.com'];
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(cells)]));

    const clinicRepo = makeClinicRepo({
      findClinicByEmailIlike: vi.fn().mockResolvedValue({ id: 99 })
    });
    const cmd = new UploadClinicCommand({
      clinicRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(clinicRepo.createClinic).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'EMAIL_CONFLICT')).toBe(true);
  });

  it('updates existing clinic when locationName + providerName already exist', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));

    const existingClinic = { id: 55 };
    const clinicRepo = makeClinicRepo({
      findClinicByLocationAndName: vi.fn().mockResolvedValue(existingClinic)
    });
    const cmd = new UploadClinicCommand({
      clinicRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(clinicRepo.updateClinic).toHaveBeenCalledOnce();
    expect(clinicRepo.createClinic).not.toHaveBeenCalled();
    expect(result.summary.updated).toBe(1);
  });
});
