import { buildValidationMessage } from '../utils/utils.js';

export class AppError extends Error {
  constructor(message, code, statusCode = 500) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class InvalidOtpError extends AppError {
  constructor() {
    super('OTP is invalid or has expired', 'INVALID_OTP', 400);
  }
}

export class ConflictError extends AppError {
  constructor(message) {
    super(message, 'CONFLICT', 409);
  }
}

export class NotFoundError extends AppError {
  constructor(message) {
    super(message, 'NOT_FOUND', 404);
  }
}

export class BadRequestError extends AppError {
  constructor(message) {
    super(message, 'BAD_REQUEST', 400);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message) {
    super(message, 'UNAUTHORIZED', 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message) {
    super(message, 'FORBIDDEN', 403);
  }
}

export class InternalServerError extends AppError {
  constructor(message) {
    super(message, 'INTERNAL_SERVER_ERROR', 500);
  }
}

export class ValidationError extends AppError {
  constructor(errors, message = null) {
    super(message || buildValidationMessage(errors), 'VALIDATION_ERROR', 400);
    this.errors = errors; // [{ field, message }]
  }
}
