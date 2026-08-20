import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRedisFallbackRateLimitStore } from '../redis-fallback-rate-limit.store.js';

vi.mock('../../infrastructure/logging/logger.js', () => ({
  logger: {
    child: () => ({
      info: vi.fn(),
      warn: vi.fn()
    })
  }
}));

function incrAsync(store, key, timeWindow, max) {
  return new Promise((resolve, reject) => {
    store.incr(key, (err, res) => (err ? reject(err) : resolve(res)), timeWindow, max);
  });
}

describe('createRedisFallbackRateLimitStore', () => {
  let Store;
  let redisIncr;
  let redis;

  beforeEach(() => {
    redisIncr = vi.fn();
    redis = {
      defineCommand: vi.fn(),
      rateLimit: redisIncr
    };
    Store = createRedisFallbackRateLimitStore({ redis, fallbackMax: 10 });
  });

  it('uses Redis when incr succeeds', async () => {
    redisIncr.mockImplementation((_key, _tw, _max, _ce, _eb, cb) => {
      cb(null, [1, 60000]);
    });

    const store = new Store({ continueExceeding: false, exponentialBackoff: false });
    const res = await incrAsync(store, '127.0.0.1', 60000, 100);

    expect(res.current).toBe(1);
    expect(store.usingFallback).toBe(false);
  });

  it('falls back to in-memory when Redis errors', async () => {
    redisIncr.mockImplementation((_key, _tw, _max, _ce, _eb, cb) => {
      cb(new Error('Connection refused'));
    });

    const store = new Store({ continueExceeding: false, exponentialBackoff: false });
    const res = await incrAsync(store, '127.0.0.1', 60000, 100);

    expect(res.current).toBe(1);
    expect(store.usingFallback).toBe(true);
  });

  it('reports current above global max once fallback limit is exceeded', async () => {
    redisIncr.mockImplementation((_key, _tw, _max, _ce, _eb, cb) => {
      cb(new Error('down'));
    });

    const store = new Store({ continueExceeding: false, exponentialBackoff: false });

    for (let i = 0; i < 10; i++) {
      await incrAsync(store, '10.0.0.1', 60000, 100);
    }

    const res = await incrAsync(store, '10.0.0.1', 60000, 100);
    expect(res.current).toBe(101);
  });
});
