import { validateRequiredFields, toNullableDateOnly, toNullableInt } from '../utils/csv-import.utils.js';
import { VALID_PRIORITIES, CASE_STATUSES } from '../parsers/csv-case.parser.js';

const REQUIRED_FIELDS = ['incidentDate', 'email', 'firstName', 'lastName'];

export function validateCaseRow(item) {
  const { rowNumber, row } = item;
  const errors = [...validateRequiredFields(row, REQUIRED_FIELDS, rowNumber)];

  // ── Date coercions ──────────────────────────────────────────────────────────
  const incidentDate = toNullableDateOnly(row.incidentDate);
  const dateOfBirth = toNullableDateOnly(row.dateOfBirth);

  if (!incidentDate) {
    errors.push({
      row: rowNumber,
      field: 'incidentDate',
      code: 'INVALID_DATE',
      message: 'incidentDate must be YYYY-MM-DD'
    });
  }

  if (row.dateOfBirth && !dateOfBirth) {
    errors.push({
      row: rowNumber,
      field: 'dateOfBirth',
      code: 'INVALID_DATE',
      message: 'dateOfBirth must be YYYY-MM-DD'
    });
  }

  // ── Integer coercions ───────────────────────────────────────────────────────
  const originalLeadId = toNullableInt(row.originalLeadId);

  if (row.originalLeadId && Number.isNaN(originalLeadId)) {
    errors.push({
      row: rowNumber,
      field: 'originalLeadId',
      code: 'INVALID_INTEGER',
      message: 'originalLeadId must be a valid integer'
    });
  }

  const statusRaw = String(row.status || '').trim();
  if (statusRaw && !CASE_STATUSES.has(statusRaw)) {
    errors.push({
      row: rowNumber,
      field: 'status',
      code: 'INVALID_ENUM_VALUE',
      message: `status must be one of: ${[...CASE_STATUSES].join(', ')}`
    });
  }

  const priority = String(row.priority || 'medium').toLowerCase();

  return {
    errors,
    coerced: {
      incidentDate,
      dateOfBirth,
      originalLeadId,
      caseStatusCode: String(row.status || '').trim(),
      priority: VALID_PRIORITIES.has(priority) ? priority : 'medium',
      email: String(row.email || '')
        .trim()
        .toLowerCase(),
      caseNumber: String(row.caseNumber || '').trim(),
      assignedToRaw: String(row.assignedTo || '').trim(),
      referralContactRaw: String(row.referralContactId || '').trim()
    }
  };
}
