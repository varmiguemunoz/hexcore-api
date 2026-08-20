import { BadRequestError } from '../../../../shared/errors/app.error.js';

const MAX_BUFFER_BYTES = 20 * 1024 * 1024;
const DEFAULT_MAX_ROWS = 1000;
const CSV_MIME_TYPES = new Set(['text/csv', 'application/csv', 'application/vnd.ms-excel', 'text/plain']);

const stripBom = (value) => (value.startsWith('﻿') ? value.slice(1) : value);

export class CsvImportValidationError extends Error {
  constructor(errors, summary = null) {
    super('CSV import validation failed');
    this.name = 'CsvImportValidationError';
    this.errors = Array.isArray(errors) ? errors : [];
    this.summary = summary;
  }
}

export function normalizeHeaderKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function assertSingleCsvFile(filePart) {
  if (!filePart?.file) {
    throw new BadRequestError('No CSV file provided');
  }

  const filename = String(filePart.filename || '').toLowerCase();
  const mimetype = String(filePart.mimetype || '').toLowerCase();
  const isCsvExtension = filename.endsWith('.csv');
  const isCsvMime = CSV_MIME_TYPES.has(mimetype);

  if (!isCsvExtension && !isCsvMime) {
    throw new BadRequestError('Invalid file type. Only CSV is allowed');
  }
}

async function readStreamUtf8(stream) {
  let totalBytes = 0;
  const chunks = [];

  for await (const chunk of stream) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BUFFER_BYTES) {
      throw new BadRequestError('CSV file is too large');
    }
    chunks.push(chunk);
  }

  return stripBom(Buffer.concat(chunks).toString('utf8'));
}

export async function parseCsvFile(filePart, { maxRows = DEFAULT_MAX_ROWS } = {}) {
  assertSingleCsvFile(filePart);

  const raw = await readStreamUtf8(filePart.file);
  if (!raw.trim()) {
    throw new BadRequestError('CSV file is empty');
  }

  const rows = parseCsvText(raw);
  if (rows.length < 2) {
    throw new BadRequestError('CSV must include header and at least one row');
  }

  const headerCells = rows[0].map((cell) => String(cell || '').trim());
  const normalizedHeaders = headerCells.map(normalizeHeaderKey);

  if (normalizedHeaders.some((key) => !key)) {
    throw new BadRequestError('CSV contains empty header columns');
  }

  const body = rows
    .slice(1)
    .map((cells, index) => ({ rowNumber: index + 2, cells }))
    .filter(({ cells }) => cells.some((cell) => String(cell || '').trim() !== ''));

  if (!body.length) {
    throw new BadRequestError('CSV has no data rows');
  }

  if (body.length > maxRows) {
    throw new BadRequestError(`CSV exceeds max rows (${maxRows})`);
  }

  return {
    headers: headerCells,
    normalizedHeaders,
    rows: body
  };
}

function parseCsvText(text) {
  const records = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  const commitField = () => {
    row.push(field);
    field = '';
  };

  const commitRow = () => {
    records.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (ch === '"') {
      const next = text[i + 1];
      if (inQuotes && next === '"') {
        field += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (ch === ',' && !inQuotes) {
      commitField();
      continue;
    }

    if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      commitField();
      commitRow();
      continue;
    }

    field += ch;
  }

  commitField();
  if (row.length > 1 || String(row[0] || '').trim() !== '') {
    commitRow();
  }

  return records;
}

export function rowToObject(headers, cells) {
  const row = {};
  headers.forEach((header, index) => {
    row[header] = (cells[index] ?? '').toString().trim();
  });
  return row;
}

export function resolveAliases(rowObject, aliasMap) {
  const normalizedIndex = new Map();
  Object.keys(rowObject).forEach((key) => {
    normalizedIndex.set(normalizeHeaderKey(key), rowObject[key]);
  });

  const resolved = {};
  Object.entries(aliasMap).forEach(([canonical, aliases]) => {
    const candidates = [canonical, ...(aliases || [])];
    for (const alias of candidates) {
      const normalizedAlias = normalizeHeaderKey(alias);
      if (normalizedIndex.has(normalizedAlias)) {
        resolved[canonical] = normalizedIndex.get(normalizedAlias);
        break;
      }
    }
    if (resolved[canonical] === undefined) {
      resolved[canonical] = '';
    }
  });

  return resolved;
}

export function findUnknownHeaders(headers, aliasMap) {
  const accepted = new Set();
  Object.entries(aliasMap).forEach(([canonical, aliases]) => {
    accepted.add(normalizeHeaderKey(canonical));
    (aliases || []).forEach((alias) => accepted.add(normalizeHeaderKey(alias)));
  });

  return headers.filter((header) => !accepted.has(normalizeHeaderKey(header)));
}

export function validateRequiredFields(row, requiredFields, rowNumber) {
  const missing = [];
  for (const field of requiredFields) {
    const value = row[field];
    if (value === undefined || value === null || String(value).trim() === '') {
      missing.push(field);
    }
  }
  if (!missing.length) return [];

  return missing.map((field) => ({
    row: rowNumber,
    field,
    code: 'MISSING_REQUIRED_FIELD',
    message: `${field} is required`
  }));
}

export function toNullableInt(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const parsed = Number.parseInt(String(value), 10);
  return Number.isInteger(parsed) ? parsed : Number.NaN;
}

export function toNullableDecimal(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const parsed = Number.parseFloat(String(value));
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function toNullableDateOnly(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const raw = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  return raw + 'T00:00:00.000Z';
}

export function toNullableBool(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'y'].includes(normalized)) return true;
  if (['false', '0', 'no', 'n'].includes(normalized)) return false;
  return null;
}

export function buildSummary({ totalRows, created, updated, failed }) {
  return { totalRows, created, updated, failed };
}
