import { createRequire } from 'node:module';
import { logger } from '../infrastructure/logging/logger.js';

const require = createRequire(import.meta.url);
const LocalStore = require('@fastify/rate-limit/store/LocalStore');
const RedisStore = require('@fastify/rate-limit/store/RedisStore');

const storeLogger = logger.child({ module: 'rate-limit-store' });

export function createRedisFallbackRateLimitStore({ redis, fallbackMax, nameSpace = 'hexcore-rate-limit-' }) {
  class RedisFallbackRateLimitStore {
    constructor(options, stores = {}) {
      this.continueExceeding = options.continueExceeding;
      this.exponentialBackoff = options.exponentialBackoff;
      this.cache = options.cache ?? 5000;
      this.fallbackMax = fallbackMax;
      this.nameSpace = nameSpace;

      this.redisStore =
        stores.redisStore ?? new RedisStore(this.continueExceeding, this.exponentialBackoff, redis, this.nameSpace);
      this.localStore =
        stores.localStore ?? new LocalStore(this.continueExceeding, this.exponentialBackoff, this.cache);
      this.usingFallback = false;
    }

    incr(key, cb, timeWindow, max) {
      this.redisStore.incr(
        key,
        (err, res) => {
          if (!err) {
            if (this.usingFallback) {
              this.usingFallback = false;
              storeLogger.info('Rate limit Redis recovered; using shared store again', {
                operation: 'rate_limit.event',
                event: 'redis_recovered'
              });
            }
            return cb(null, res);
          }

          if (!this.usingFallback) {
            this.usingFallback = true;
            storeLogger.warn('Rate limit Redis unavailable; using in-memory fallback', {
              operation: 'rate_limit.event',
              event: 'redis_fallback',
              fallbackMax: this.fallbackMax,
              errorMessage: err?.message
            });
          }

          this.localStore.incr(
            key,
            (localErr, localRes) => {
              if (localErr) {
                return cb(localErr, null);
              }
              // Plugin compares current to global max (e.g. 100), not fallbackMax — bump
              // current so isExceeded fires once the stricter in-memory limit is hit.
              if (localRes.current > this.fallbackMax) {
                return cb(null, { current: max + 1, ttl: localRes.ttl });
              }
              cb(null, localRes);
            },
            timeWindow,
            this.fallbackMax
          );
        },
        timeWindow,
        max
      );
    }

    child(routeOptions) {
      const childStore = new RedisFallbackRateLimitStore(
        {
          continueExceeding: routeOptions.continueExceeding ?? this.continueExceeding,
          exponentialBackoff: routeOptions.exponentialBackoff ?? this.exponentialBackoff,
          cache: routeOptions.cache ?? this.cache
        },
        {
          redisStore: this.redisStore.child(routeOptions),
          localStore: this.localStore.child(routeOptions)
        }
      );
      childStore.usingFallback = this.usingFallback;
      return childStore;
    }
  }

  return RedisFallbackRateLimitStore;
}
