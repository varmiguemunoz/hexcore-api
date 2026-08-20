import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UploadPartnerCommand } from '../upload-partner.command.js';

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
    toNullableDecimal: vi.fn((v) => (v !== '' && v != null ? parseFloat(v) : null)),
    toNullableInt: vi.fn((v) => (v !== '' && v != null ? parseInt(v, 10) : null)),
    buildSummary: vi.fn((args) => args)
  };
});

import {
  parseCsvFile,
  findUnknownHeaders,
  validateRequiredFields,
  toNullableInt
} from '../../utils/csv-import.utils.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

const HEADERS = ['partnerType', 'organizationName', 'mainPhone', 'generalEmail', 'relationshipOwnerId'];

function makeParsedCsv(rows = []) {
  return { headers: HEADERS, rows };
}

function makeRow(cells, rowNumber = 1) {
  return { cells, rowNumber };
}

function makePartnerRepo(overrides = {}) {
  return {
    findExistingPartnerByName: vi.fn().mockResolvedValue(null),
    createPartner: vi.fn().mockResolvedValue({ id: 200 }),
    updatePartner: vi.fn().mockResolvedValue(1),
    ...overrides
  };
}

function makeCaseActivityRepo(overrides = {}) {
  return {
    findActiveUserById: vi.fn().mockResolvedValue({ id: 5 }),
    findOrganizationUserByID: vi.fn().mockResolvedValue({ id: 5 }),
    ...overrides
  };
}

const validCells = ['law_firm', 'Acme Partners', '555-1234', 'info@acme.com', ''];

// ── Tests ────────────────────────────────────────────────────────────────────

describe('UploadPartnerCommand', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findUnknownHeaders.mockReturnValue([]);
    validateRequiredFields.mockReturnValue([]);
    toNullableInt.mockImplementation((v) => (v !== '' && v != null ? parseInt(v, 10) : null));
  });

  it('creates a partner for a valid CSV row', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));

    const partnerRepo = makePartnerRepo();
    const cmd = new UploadPartnerCommand({
      partnerRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(partnerRepo.createPartner).toHaveBeenCalledOnce();
    expect(result.summary.created).toBe(1);
  });

  it('rejects row when required fields are missing', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));
    validateRequiredFields.mockReturnValue([
      { row: 1, field: 'partnerType', code: 'REQUIRED', message: 'partnerType is required' }
    ]);

    const partnerRepo = makePartnerRepo();
    const cmd = new UploadPartnerCommand({
      partnerRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(partnerRepo.createPartner).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'REQUIRED')).toBe(true);
  });

  it('rejects row with invalid relationshipOwnerId (non-integer)', async () => {
    const cells = ['law_firm', 'Acme Partners', '555-1234', 'info@acme.com', 'notanint'];
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(cells)]));

    const partnerRepo = makePartnerRepo();
    const cmd = new UploadPartnerCommand({
      partnerRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(partnerRepo.createPartner).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'INVALID_INTEGER')).toBe(true);
  });

  it('rejects row when owner does not belong to organization', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));

    const partnerRepo = makePartnerRepo();
    const cmd = new UploadPartnerCommand({
      partnerRepo,
      caseActivityRepo: makeCaseActivityRepo({
        findOrganizationUserByID: vi.fn().mockResolvedValue(null)
      }),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(partnerRepo.createPartner).not.toHaveBeenCalled();
    expect(result.errors.some((e) => e.code === 'INVALID_OWNER')).toBe(true);
  });

  it('updates existing partner when organizationName already exists', async () => {
    parseCsvFile.mockResolvedValue(makeParsedCsv([makeRow(validCells)]));

    const existingPartner = { id: 55 };
    const partnerRepo = makePartnerRepo({
      findExistingPartnerByName: vi.fn().mockResolvedValue(existingPartner)
    });
    const cmd = new UploadPartnerCommand({
      partnerRepo,
      caseActivityRepo: makeCaseActivityRepo(),
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ organizationId: 1, userId: 5, file: Buffer.from('') });

    expect(partnerRepo.updatePartner).toHaveBeenCalledOnce();
    expect(partnerRepo.createPartner).not.toHaveBeenCalled();
    expect(result.summary.updated).toBe(1);
  });
});
