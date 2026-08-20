import { ENV } from '../config/env.js';

const LEVEL_PRIORITY = {
  trace: 10,
  debug: 20,
  info: 30,
  warn: 40,
  error: 50,
  fatal: 60
};

const NORMALIZED_LEVEL = String(ENV.OBS_LOG_LEVEL || 'info').toLowerCase();
const MIN_LEVEL = LEVEL_PRIORITY[NORMALIZED_LEVEL] ? NORMALIZED_LEVEL : 'info';
const LOGGING_ENABLED = String(ENV.OBS_LOG_ENABLED || 'true').toLowerCase() !== 'false';
const PRETTY_LOGS = String(ENV.OBS_LOG_PRETTY || 'false').toLowerCase() === 'true';
const SERVICE_NAME = process.env.OBS_LOG_SERVICE || 'hexcore-api';
const INCLUDE_STACK = String(ENV.APP_ENV || '').toLowerCase() !== 'prod';

function omitUndefined(input) {
  if (!input || typeof input !== 'object') return input;

  if (Array.isArray(input)) {
    return input.map(omitUndefined).filter((value) => value !== undefined);
  }

  const result = {};
  for (const [key, value] of Object.entries(input)) {
    const nextValue = omitUndefined(value);
    if (nextValue !== undefined) {
      result[key] = nextValue;
    }
  }
  return result;
}

function shouldLog(level) {
  return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[MIN_LEVEL];
}

function writeLog(level, payload) {
  if (!LOGGING_ENABLED || !shouldLog(level)) return;

  const entry = omitUndefined({
    timestamp: new Date().toISOString(),
    level,
    service: SERVICE_NAME,
    env: ENV.APP_ENV,
    ...payload
  });

  const serialized = PRETTY_LOGS ? JSON.stringify(entry, null, 2) : JSON.stringify(entry);
  const stream = level === 'error' || level === 'fatal' ? process.stderr : process.stdout;
  stream.write(`${serialized}\n`);
}

export function safeError(error) {
  if (!error) return undefined;

  const safe = {
    name: error.name,
    message: error.message,
    code: error.code,
    statusCode: error.statusCode
  };

  if (INCLUDE_STACK && error.stack) {
    safe.stack = error.stack;
  }

  if (error.cause) {
    safe.cause = {
      name: error.cause.name,
      message: error.cause.message
    };
  }

  return omitUndefined(safe);
}

function buildLogger(baseContext = {}) {
  return {
    child(context = {}) {
      return buildLogger({ ...baseContext, ...context });
    },
    trace(message, metadata = {}) {
      writeLog('trace', { message, ...baseContext, ...metadata });
    },
    debug(message, metadata = {}) {
      writeLog('debug', { message, ...baseContext, ...metadata });
    },
    info(message, metadata = {}) {
      writeLog('info', { message, ...baseContext, ...metadata });
    },
    warn(message, metadata = {}) {
      writeLog('warn', { message, ...baseContext, ...metadata });
    },
    error(message, metadata = {}) {
      writeLog('error', { message, ...baseContext, ...metadata });
    },
    fatal(message, metadata = {}) {
      writeLog('fatal', { message, ...baseContext, ...metadata });
    }
  };
}

export function levelForStatus(statusCode = 500) {
  if (statusCode >= 500) return 'error';
  if (statusCode >= 400) return 'warn';
  return 'info';
}

export const logger = buildLogger();
