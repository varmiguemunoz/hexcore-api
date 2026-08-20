import { CsvImportValidationError, buildSummary } from '../utils/csv-import.utils.js';

export async function mapLeadRow({ rowNumber, coerced, organizationId, caseActivityRepo, counters, transaction }) {
  const { assignedToRaw, assignedToAsInt } = coerced;
  let resolvedAssignedTo = null;

  if (!assignedToRaw) {
    return { resolvedAssignedTo };
  }

  let assignedUser = null;

  if (assignedToRaw.includes('@')) {
    assignedUser = await caseActivityRepo.findActiveUserByEmail(
      { email: assignedToRaw.toLowerCase() },
      { transaction }
    );
    if (!assignedUser) {
      throw new CsvImportValidationError(
        [{ row: rowNumber, field: 'assignedTo', code: 'INVALID_ASSIGNEE', message: 'assignedTo email does not exist' }],
        buildSummary({ ...counters, failed: 1 })
      );
    }
  } else if (!Number.isInteger(assignedToAsInt) || assignedToAsInt < 1) {
    throw new CsvImportValidationError(
      [
        {
          row: rowNumber,
          field: 'assignedTo',
          code: 'INVALID_ASSIGNEE',
          message: 'assignedTo must be a valid user id or email'
        }
      ],
      buildSummary({ ...counters, failed: 1 })
    );
  } else {
    assignedUser = await caseActivityRepo.findActiveUserById({ id: assignedToAsInt }, { transaction });
    if (!assignedUser) {
      throw new CsvImportValidationError(
        [
          {
            row: rowNumber,
            field: 'assignedTo',
            code: 'INVALID_ASSIGNEE',
            message: 'assignedTo user id does not exist'
          }
        ],
        buildSummary({ ...counters, failed: 1 })
      );
    }
  }

  if (assignedUser) {
    const activeOrgUser = await caseActivityRepo.findOrganizationUserByID(
      { userId: assignedUser.id, organizationId },
      { transaction }
    );
    if (!activeOrgUser) {
      throw new CsvImportValidationError(
        [
          {
            row: rowNumber,
            field: 'assignedTo',
            code: 'INVALID_ASSIGNEE',
            message: 'assignedTo is invalid for this organization'
          }
        ],
        buildSummary({ ...counters, failed: 1 })
      );
    }
    resolvedAssignedTo = assignedUser.id;
  }

  return { resolvedAssignedTo };
}
