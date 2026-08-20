import Redis from 'ioredis';
import { ENV } from '../config/env.js';

export const BULLMQ_PREFIX = '{bull}';

function buildRedisConfig() {
  const config = {
    host: ENV.REDIS_HOST,
    port: ENV.REDIS_PORT,
    maxRetriesPerRequest: null,
    enableReadyCheck: false
  };

  if (ENV.REDIS_TLS === 'true') {
    config.tls = { checkServerIdentity: () => undefined };
  }

  return config;
}

export function createQueueConnection() {
  return new Redis(buildRedisConfig());
}

export function createWorkerConnection() {
  return new Redis(buildRedisConfig());
}
