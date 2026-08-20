import { beforeEach, describe, expect, it, vi } from 'vitest';

const redisSetMock = vi.fn();
const redisExpireMock = vi.fn();
const jwtSignMock = vi.fn();
const randomUuidMock = vi.fn();

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: (...args: unknown[]) => jwtSignMock(...args)
  }
}));

vi.mock('crypto', () => ({
  default: {
    randomUUID: () => randomUuidMock()
  }
}));

vi.mock('../../redis/redis.client.js', () => ({
  redisClient: {
    set: (...args: unknown[]) => redisSetMock(...args),
    expire: (...args: unknown[]) => redisExpireMock(...args),
    get: vi.fn(),
    del: vi.fn(),
    scanStream: vi.fn()
  }
}));

import { sessionAdapter } from '../session.adapter.js';

describe('session.adapter key uniqueness', () => {
  beforeEach(() => {
    redisSetMock.mockReset().mockResolvedValue('OK');
    redisExpireMock.mockReset().mockResolvedValue(1);
    jwtSignMock.mockReset().mockReturnValue('signed-token');

    let seq = 0;
    randomUuidMock.mockReset().mockImplementation(() => `uuid-${seq++}`);
  });

  it('generates unique session keys even when Date.now collides', async () => {
    const dateNowSpy = vi.spyOn(Date, 'now').mockReturnValue(1714482000000);

    try {
      const iterations = 1000;
      const keys = new Set<string>();

      for (let i = 0; i < iterations; i += 1) {
        const { key } = await sessionAdapter.createSession({
          userId: 10,
          organizationId: 20,
          permissions: []
        });
        keys.add(key);
      }

      expect(keys.size).toBe(iterations);
      expect(randomUuidMock).toHaveBeenCalledTimes(iterations);
      expect(Array.from(keys)[0]).toMatch(/^session:10:20:uuid-\d+$/);
    } finally {
      dateNowSpy.mockRestore();
    }
  });
});
