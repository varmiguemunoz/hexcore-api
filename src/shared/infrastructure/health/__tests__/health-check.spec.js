import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { withTimeout, runDependencyChecks, buildHealthPayload, HEALTH_CHECK_TIMEOUT_MS } from '../health-check.js';

describe('withTimeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves when the promise completes before the timeout', async () => {
    const result = await withTimeout(Promise.resolve('ok'), 2000, 'test');
    expect(result).toBe('ok');
  });

  it('rejects when the promise exceeds the timeout', async () => {
    const pending = new Promise(() => {});
    const assertion = expect(withTimeout(pending, 100, 'postgres')).rejects.toThrow(
      'postgres health check timed out after 100ms'
    );

    await vi.advanceTimersByTimeAsync(100);
    await assertion;
  });
});

describe('runDependencyChecks', () => {
  it('returns healthy when postgres and redis respond', async () => {
    const prisma = { $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const redisClient = { ping: vi.fn().mockResolvedValue('PONG') };

    const result = await runDependencyChecks({ prisma, redisClient });

    expect(result).toEqual({
      healthy: true,
      status: 'healthy',
      checks: { postgres: 'healthy', redis: 'healthy' }
    });
    expect(prisma.$queryRaw).toHaveBeenCalledOnce();
    expect(redisClient.ping).toHaveBeenCalledOnce();
  });

  it('returns unhealthy with postgres error details', async () => {
    const prisma = {
      $queryRaw: vi.fn().mockRejectedValue(new Error('connection refused'))
    };
    const redisClient = { ping: vi.fn().mockResolvedValue('PONG') };

    const result = await runDependencyChecks({ prisma, redisClient });

    expect(result.healthy).toBe(false);
    expect(result.status).toBe('unhealthy');
    expect(result.checks.postgres).toBe('unhealthy');
    expect(result.checks.redis).toBe('healthy');
    expect(result.errors.postgres).toBe('connection refused');
  });

  it('returns unhealthy when redis ping fails', async () => {
    const prisma = { $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const redisClient = { ping: vi.fn().mockRejectedValue(new Error('ECONNREFUSED')) };

    const result = await runDependencyChecks({ prisma, redisClient });

    expect(result.healthy).toBe(false);
    expect(result.checks.redis).toBe('unhealthy');
    expect(result.errors.redis).toBe('ECONNREFUSED');
  });

  it('returns unhealthy when redis responds with unexpected value', async () => {
    const prisma = { $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const redisClient = { ping: vi.fn().mockResolvedValue('NOPE') };

    const result = await runDependencyChecks({ prisma, redisClient });

    expect(result.healthy).toBe(false);
    expect(result.errors.redis).toContain('unexpected response');
  });

  it('times out slow dependency checks', async () => {
    vi.useFakeTimers();

    const prisma = {
      $queryRaw: vi.fn(() => new Promise(() => {}))
    };
    const redisClient = { ping: vi.fn().mockResolvedValue('PONG') };

    const pending = runDependencyChecks({ prisma, redisClient, timeoutMs: 50 });
    await vi.advanceTimersByTimeAsync(50);
    const result = await pending;

    expect(result.healthy).toBe(false);
    expect(result.errors.postgres).toContain('timed out after 50ms');

    vi.useRealTimers();
  });
});

describe('buildHealthPayload', () => {
  it('includes message only for healthy responses', () => {
    const healthy = buildHealthPayload(
      {
        healthy: true,
        status: 'healthy',
        checks: { postgres: 'healthy', redis: 'healthy' }
      },
      { message: 'hexcore API is running' }
    );

    expect(healthy.message).toBe('hexcore API is running');
    expect(healthy.status).toBe('healthy');
    expect(healthy.timestamp).toBeTypeOf('string');

    const unhealthy = buildHealthPayload({
      healthy: false,
      status: 'unhealthy',
      checks: { postgres: 'unhealthy', redis: 'healthy' },
      errors: { postgres: 'down' }
    });

    expect(unhealthy.message).toBeUndefined();
    expect(unhealthy.errors).toEqual({ postgres: 'down' });
  });

  it('exports default timeout of 2 seconds', () => {
    expect(HEALTH_CHECK_TIMEOUT_MS).toBe(2000);
  });
});
