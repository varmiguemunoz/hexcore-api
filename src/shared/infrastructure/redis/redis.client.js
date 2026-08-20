import Redis from 'ioredis';
import { ENV } from '../config/env.js';
import { logger, safeError } from '../logging/logger.js';

const redisLogger = logger.child({ module: 'redis' });

const redisConfig = {
  host: ENV.REDIS_HOST,
  port: ENV.REDIS_PORT,
  connectTimeout: 10000,
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  enableOfflineQueue: true,
  retryStrategy(times) {
    if (times > 10) {
      redisLogger.error('Redis retry limit reached', {
        operation: 'redis.event',
        event: 'retry_limit_reached',
        times
      });
      return null;
    }
    const delay = Math.min(times * 50, 2000);
    redisLogger.warn('Redis retrying connection', {
      operation: 'redis.event',
      event: 'retry',
      times,
      delayMs: delay
    });
    return delay;
  }
};

if (ENV.REDIS_TLS === 'true') {
  redisConfig.tls = {
    checkServerIdentity: () => undefined // Disable hostname verification for AWS
  };
}

const redisClient = new Redis(redisConfig);

redisClient.on('connect', () =>
  redisLogger.info('Redis connected', {
    operation: 'redis.event',
    event: 'connect',
    host: ENV.REDIS_HOST,
    port: ENV.REDIS_PORT
  })
);
redisClient.on('ready', () =>
  redisLogger.info('Redis ready', {
    operation: 'redis.event',
    event: 'ready'
  })
);
redisClient.on('close', () =>
  redisLogger.warn('Redis connection closed', {
    operation: 'redis.event',
    event: 'close'
  })
);
redisClient.on('end', () =>
  redisLogger.warn('Redis connection ended', {
    operation: 'redis.event',
    event: 'end'
  })
);
redisClient.on('reconnecting', (delay) =>
  redisLogger.warn('Redis reconnecting', {
    operation: 'redis.event',
    event: 'reconnecting',
    delayMs: delay
  })
);
redisClient.on('error', (err) => {
  redisLogger.error('Redis error', {
    operation: 'redis.event',
    event: 'error',
    error: safeError(err),
    code: err.code,
    errno: err.errno,
    syscall: err.syscall,
    address: err.address,
    port: err.port
  });
});

export { redisClient };
