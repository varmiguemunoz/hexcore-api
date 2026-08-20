import { randomUUID } from 'crypto';
import { levelForStatus, logger, safeError } from './logger.js';
import { sanitizeHeaders, sanitizeObject } from './redact.js';
import { ENV } from '../config/env.js';

const requestLogger = logger.child({ module: 'http' });

function pickRequestId(request) {
  const incoming = request.headers['x-request-id'];
  if (typeof incoming === 'string' && incoming.trim()) return incoming.trim();
  if (Array.isArray(incoming) && incoming[0]?.trim()) return incoming[0].trim();
  return randomUUID();
}

function getUserContext(request) {
  return {
    userId: request.redisData?.userId,
    organizationId: request.redisData?.organizationId
  };
}

function getRoutePattern(request) {
  return request.routeOptions?.url || request.routerPath || request.url;
}

function getDurationMs(startedAt) {
  if (!startedAt) return undefined;
  const durationNs = process.hrtime.bigint() - startedAt;
  return Number(durationNs / BigInt(1e6));
}

function maybeParsePayload(payload) {
  if (payload === null || payload === undefined) return payload;

  if (typeof payload === 'string') {
    const trimmed = payload.trim();
    if (!trimmed) return trimmed;

    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }

  return payload;
}

function logByLevel(level, message, metadata) {
  if (level === 'error') return requestLogger.error(message, metadata);
  if (level === 'warn') return requestLogger.warn(message, metadata);
  return requestLogger.info(message, metadata);
}

export async function observabilityPlugin(fastify) {
  fastify.addHook('onRequest', async (request, reply) => {
    const requestId = pickRequestId(request);
    request.observability = {
      requestId,
      startedAt: process.hrtime.bigint()
    };

    request.headers['x-request-id'] = requestId;
    reply.header('x-request-id', requestId);

    const metadata = {
      operation: 'request.started',
      requestId,
      method: request.method,
      url: request.url,
      route: getRoutePattern(request),
      ip: request.ip,
      userAgent: request.headers['user-agent'],
      query: sanitizeObject(request.query),
      routeParams: sanitizeObject(request.params),
      headers: sanitizeHeaders(request.headers),
      ...getUserContext(request)
    };

    if (String(ENV.OBS_LOG_REQUEST_BODY || 'false').toLowerCase() === 'true' && request.body !== undefined) {
      metadata.body = sanitizeObject(request.body);
    }

    requestLogger.info('Incoming request', metadata);
  });

  fastify.addHook('onSend', async (request, _reply, payload) => {
    if (String(ENV.OBS_LOG_RESPONSE_BODY || 'false').toLowerCase() !== 'true') {
      return payload;
    }

    request.observability = request.observability || {};
    request.observability.responseBody = sanitizeObject(maybeParsePayload(payload));
    return payload;
  });

  fastify.addHook('onResponse', async (request, reply) => {
    const requestId = request.observability?.requestId || request.headers['x-request-id'] || request.id;
    const statusCode = reply.statusCode || 200;
    const level = levelForStatus(statusCode);

    const metadata = {
      operation: 'request.completed',
      requestId,
      method: request.method,
      url: request.url,
      route: getRoutePattern(request),
      statusCode,
      durationMs: getDurationMs(request.observability?.startedAt),
      ...getUserContext(request)
    };

    if (request.observability?.responseBody !== undefined) {
      metadata.responseBody = request.observability.responseBody;
    }

    logByLevel(level, 'Request completed', metadata);
  });

  fastify.addHook('onError', async (request, reply, error) => {
    const requestId = request.observability?.requestId || request.headers['x-request-id'] || request.id;
    const statusCode = error.statusCode || reply.statusCode || 500;
    const level = levelForStatus(statusCode);

    const metadata = {
      operation: 'request.failed',
      requestId,
      method: request.method,
      url: request.url,
      route: getRoutePattern(request),
      statusCode,
      durationMs: getDurationMs(request.observability?.startedAt),
      ...getUserContext(request),
      error: safeError(error)
    };

    logByLevel(level, 'Request failed', metadata);
  });
}
