const IS_DEV = ['local', 'development', 'staging'].includes((process.env.APP_ENV ?? 'local').toLowerCase());

const PRISMA_CODE_MESSAGES = {
  P2000: 'The value provided is too long for the field.',
  P2001: 'The record you are looking for does not exist.',
  P2002: 'A record with this value already exists.',
  P2003: 'Cannot complete this action — a referenced record does not exist.',
  P2004: 'A database constraint was violated.',
  P2005: 'The value stored in the database is invalid for the field type.',
  P2006: 'The value provided is not valid for this field.',
  P2007: 'Data validation error.',
  P2008: 'Failed to parse the query.',
  P2009: 'Failed to validate the query.',
  P2010: 'Raw query failed.',
  P2011: 'A required field cannot be null.',
  P2012: 'A required value is missing.',
  P2013: 'A required argument is missing.',
  P2014: 'This change would violate a required relationship.',
  P2015: 'A related record could not be found.',
  P2016: 'A query interpretation error occurred.',
  P2017: 'The records for this relation are not connected.',
  P2018: 'Required connected records were not found.',
  P2019: 'An input error occurred.',
  P2020: 'A value is out of the allowed range for this field.',
  P2021: 'The table does not exist in the current database.',
  P2022: 'The column does not exist in the current database.',
  P2023: 'Inconsistent column data.',
  P2024: 'Timed out waiting for a database connection.',
  P2025: 'Record not found.',
  P2026: 'The database does not support this query feature.',
  P2027: 'Multiple errors occurred during execution.',
  P2028: 'Transaction error.',
  P2030: 'Cannot find a fulltext index.',
  P2031: 'Prisma requires MongoDB to run as a replica set.',
  P2033: 'A value exceeds the integer limit.',
  P2034: 'Transaction failed due to a conflict or deadlock — please retry.'
};

function extractKnownErrorDetails(error) {
  const meta = error.meta ?? {};

  switch (error.code) {
    case 'P2002': {
      const fields = Array.isArray(meta.target) ? meta.target.join(', ') : (meta.target ?? 'unknown field');
      return { message: `A record with this ${fields} already exists.`, field: fields };
    }
    case 'P2003': {
      const field = meta.field_name ?? meta.column ?? 'a referenced field';
      return { message: `Cannot complete — the referenced record for "${field}" does not exist.`, field };
    }
    case 'P2011': {
      const field = meta.constraint ?? 'unknown field';
      return { message: `The field "${field}" cannot be empty.`, field };
    }
    case 'P2012': {
      const field = meta.path ?? 'unknown field';
      return { message: `A required value is missing: "${field}".`, field };
    }
    case 'P2025': {
      const cause = meta.cause ?? '';
      return { message: cause ? `Record not found: ${cause}` : 'Record not found.' };
    }
    default:
      return { message: PRISMA_CODE_MESSAGES[error.code] ?? 'A database error occurred.' };
  }
}

function extractModelFromMessage(rawMessage) {
  const m = rawMessage.match(/`prisma\.(\w+)\.\w+\(\)`/);
  return m ? m[1] : null;
}

function parseValidationError(rawMessage) {
  const model = extractModelFromMessage(rawMessage);
  const modelLabel = model ? ` when creating/updating "${model}"` : '';

  const unknownArg = rawMessage.match(/Unknown argument [`']([^`']+)[`']/);
  if (unknownArg) {
    return `The field "${unknownArg[1]}" does not exist${modelLabel}. Remove it from the request.`;
  }

  const missingArg = rawMessage.match(/Argument [`']([^`']+)[`'] is missing/);
  if (missingArg) {
    const field = missingArg[1];
    const isRelation = rawMessage.includes(`${field}: {`) && rawMessage.includes('connect:');
    if (isRelation) {
      return `A required field is missing${modelLabel}. Ensure all required ID fields are provided (the "${field}" relation must be connected via its ID field).`;
    }
    return `A required field "${field}" is missing${modelLabel}.`;
  }

  const nullArg = rawMessage.match(/Argument [`']([^`']+)[`'] must not be null/);
  if (nullArg) {
    return `The field "${nullArg[1]}" cannot be null${modelLabel} — a value is required.`;
  }

  const invalidValue = rawMessage.match(/Invalid value for argument [`']([^`']+)[`']/);
  if (invalidValue) {
    return `Invalid value provided for field "${invalidValue[1]}"${modelLabel}.`;
  }

  return `The request data is invalid${modelLabel}. Check that all required fields are provided with correct types.`;
}

export function formatPrismaError(error) {
  const constructorName = error?.constructor?.name ?? '';
  const errorName = error?.name ?? '';
  const name = constructorName || errorName;

  if (
    name === 'PrismaClientKnownRequestError' ||
    errorName === 'PrismaClientKnownRequestError' ||
    (typeof error?.code === 'string' && error.code.startsWith('P2') && error.meta !== undefined)
  ) {
    const { message, field } = extractKnownErrorDetails(error);
    const result = {
      statusCode: 400,
      code: `DB_ERROR_${error.code}`,
      error: 'Database Error',
      message,
      success: false
    };
    if (IS_DEV) {
      result.debug = {
        prismaCode: error.code,
        model: error.meta?.modelName ?? null,
        field: field ?? error.meta?.target ?? null,
        hint: PRISMA_CODE_MESSAGES[error.code] ?? null
      };
    }
    return result;
  }

  if (name === 'PrismaClientValidationError' || errorName === 'PrismaClientValidationError') {
    const message = parseValidationError(error.message ?? '');
    const result = {
      statusCode: 400,
      code: 'DB_VALIDATION_ERROR',
      error: 'Database Validation Error',
      message,
      success: false
    };
    if (IS_DEV) {
      const shortRaw = (error.message ?? '').split('\n').filter(Boolean).slice(0, 4).join(' | ');
      result.debug = { raw: shortRaw };
    }
    return result;
  }

  if (name === 'PrismaClientUnknownRequestError' || errorName === 'PrismaClientUnknownRequestError') {
    return {
      statusCode: 500,
      code: 'DB_UNKNOWN_ERROR',
      error: 'Database Error',
      message: 'An unexpected database error occurred.',
      success: false,
      ...(IS_DEV ? { debug: { raw: error.message } } : {})
    };
  }

  if (name === 'PrismaClientInitializationError' || errorName === 'PrismaClientInitializationError') {
    return {
      statusCode: 503,
      code: 'DB_CONNECTION_ERROR',
      error: 'Database Unavailable',
      message: 'Unable to connect to the database. Please try again.',
      success: false
    };
  }

  return null;
}

export function isPrismaError(error) {
  const constructorName = error?.constructor?.name ?? '';
  const errorName = error?.name ?? '';

  if (constructorName.startsWith('PrismaClient') || errorName.startsWith('PrismaClient')) {
    return true;
  }

  if (typeof error?.code === 'string' && error.code.startsWith('P2')) {
    return true;
  }

  const msg = error?.message ?? '';
  if (msg.includes('Invalid `prisma.') && msg.includes('invocation')) {
    return true;
  }

  return false;
}
