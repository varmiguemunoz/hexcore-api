/**
 * Port: ILogger
 *
 * @typedef {Object} ILogger
 * @property {(message: string, context?: Record<string, unknown>) => void} info
 *   Log an informational message.
 * @property {(message: string, context?: Record<string, unknown>) => void} warn
 *   Log a warning — recoverable condition that should be monitored.
 * @property {(message: string, errorOrContext?: Error | Record<string, unknown>) => void} error
 *   Log an error — unexpected condition or exception.
 * @property {(message: string, context?: Record<string, unknown>) => void} debug
 *   Log a debug-level message — omitted in production builds.
 */

export {};
