import {
  validateRequiredFields,
  toNullableDateOnly,
  toNullableDecimal,
  CsvImportValidationError,
  buildSummary
} from '../utils/csv-import.utils.js';
import { VALID_PRIORITIES, VALID_STATUSES } from '../parsers/csv-lead.parser.js';

const REQUIRED_FIELDS = ['firstName', 'lastName', 'email', 'dateOfBirth'];

export function validateLeadRow(item, { totalRows, created, updated }) {
  const { rowNumber, row } = item;
  const errors = [...validateRequiredFields(row, REQUIRED_FIELDS, rowNumber)];

  const dateOfBirth = toNullableDateOnly(row.dateOfBirth);
  const email = String(row.email || '')
    .trim()
    .toLowerCase();
  const assignedToRaw = String(row.assignedTo || '').trim();

  if (!dateOfBirth) {
    errors.push({
      row: rowNumber,
      field: 'dateOfBirth',
      code: 'INVALID_DATE',
      message: 'dateOfBirth must be YYYY-MM-DD'
    });
  }

  const statusRaw = String(row.status || '').trim();
  if (statusRaw && !VALID_STATUSES.has(statusRaw)) {
    errors.push({
      row: rowNumber,
      field: 'status',
      code: 'INVALID_ENUM_VALUE',
      message: `status must be one of: ${[...VALID_STATUSES].join(', ')}`
    });
  }

  const estimatedValue = toNullableDecimal(row.estimatedValue);
  if (estimatedValue !== null && Number.isNaN(estimatedValue)) {
    throw new CsvImportValidationError(
      [
        {
          row: rowNumber,
          field: 'estimatedValue',
          code: 'INVALID_DECIMAL',
          message: 'estimatedValue must be a valid number'
        }
      ],
      buildSummary({ totalRows, created, updated, failed: 1 })
    );
  }

  if (errors.length) {
    throw new CsvImportValidationError(errors, buildSummary({ totalRows, created, updated, failed: 1 }));
  }

  const priority = String(row.priority || 'medium').toLowerCase();

  return {
    errors: [],
    coerced: {
      email,
      dateOfBirth,
      assignedToRaw,
      assignedToAsInt: Number.parseInt(assignedToRaw, 10),
      statusCode: String(row.status || 'new_lead').trim(),
      estimatedValue,
      priority: VALID_PRIORITIES.has(priority) ? priority : 'medium'
    }
  };
}
