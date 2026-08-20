import { AppError, ValidationError } from '../errors/app.error.js';
import { formatPrismaError, isPrismaError } from '../errors/prisma-error-formatter.js';
import { logger, safeError } from '../infrastructure/logging/logger.js';

const errorLogger = logger.child({ module: 'error-middleware' });

function getRequestContext(request) {
  return {
    requestId: request.observability?.requestId || request.headers?.['x-request-id'] || request.id,
    method: request.method,
    url: request.url,
    userId: request.redisData?.userId,
    organizationId: request.redisData?.organizationId
  };
}

function sendValidationError(reply, error, context) {
  try {
    errorLogger.warn('Validation error', {
      operation: 'app.warning',
      ...context,
      statusCode: 400,
      code: error.code,
      errors: error.errors
    });
  } catch (_) {}
  return reply.code(400).send({
    success: false,
    code: error.code,
    message: error.message,
    errors: error.errors
  });
}

function sendAppError(reply, error, context) {
  try {
    const isServerError = error.statusCode >= 500;
    if (isServerError) {
      errorLogger.error('Application error', {
        operation: 'app.error',
        ...context,
        statusCode: error.statusCode,
        code: error.code,
        error: safeError(error)
      });
    } else {
      errorLogger.warn('Application warning', {
        operation: 'app.warning',
        ...context,
        statusCode: error.statusCode,
        code: error.code
      });
    }
  } catch (_) {}
  return reply.code(error.statusCode).send({
    success: false,
    code: error.code,
    message: error.message
  });
}

function sendPrismaError(reply, formatted, rawError, context) {
  try {
    const level = formatted.statusCode >= 500 ? 'error' : 'warn';
    errorLogger[level]('Database error', {
      operation: 'app.error',
      ...context,
      statusCode: formatted.statusCode,
      code: formatted.code,
      error: safeError(rawError)
    });
  } catch (_) {}
  return reply.code(formatted.statusCode).send(formatted);
}

function sendUnhandledError(reply, error, context) {
  try {
    errorLogger.error('Unhandled error', {
      operation: 'app.error',
      ...context,
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      error: safeError(error)
    });
  } catch (_) {}
  return reply.code(500).send({
    success: false,
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred. Please try again.'
  });
}

export function errorHandler(error, request, reply) {
  try {
    const context = getRequestContext(request);

    if (context.requestId) {
      try {
        reply.header('x-request-id', context.requestId);
      } catch (_) {}
    }

    if (error instanceof ValidationError) {
      return sendValidationError(reply, error, context);
    }

    if (error instanceof AppError) {
      return sendAppError(reply, error, context);
    }

    if (isPrismaError(error)) {
      try {
        const formatted = formatPrismaError(error);
        if (formatted) return sendPrismaError(reply, formatted, error, context);
      } catch (_) {}
    }

    return sendUnhandledError(reply, error, context);
  } catch (_) {
    try {
      reply.code(500).send({
        success: false,
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred. Please try again.'
      });
    } catch (_) {}
  }
}
