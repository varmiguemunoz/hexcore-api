import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { redisClient } from '../redis/redis.client.js';
import { ENV } from '../config/env.js';
import { UnauthorizedError } from '../../errors/app.error.js';

const SESSION_TTL = 86400; // 24h seconds

export const sessionAdapter = {
  async createSession({
    userId,
    organizationId = null,
    roleId = null,
    roleKey = null,
    roleLabel = null,
    permissions = [],
    extra = {}
  }) {
    const key = `session:${userId}:${organizationId ?? 'noorg'}:${crypto.randomUUID()}`;

    const payload = {
      key,
      userId,
      organizationId,
      roleId,
      roleKey,
      roleLabel,
      permissions,
      ...extra
    };

    await redisClient.set(key, JSON.stringify(payload));
    await redisClient.expire(key, SESSION_TTL);

    const token = jwt.sign({ key, userId, organizationId, roleId, roleKey, permissions }, ENV.JWT_SECRET_KEY, {
      expiresIn: '24h'
    });

    return { token, key };
  },

  async deleteSession(key) {
    if (!key) return;
    await redisClient.del(key);
  },

  async getSession(key) {
    const raw = await redisClient.get(key);
    if (!raw) throw new UnauthorizedError('Login required');
    return JSON.parse(raw);
  },

  async deleteSessionsByUserId(userId) {
    if (!userId) return 0;

    let removed = 0;
    const stream = redisClient.scanStream({ match: `session:${userId}:*`, count: 200 });
    for await (const keys of stream) {
      if (!Array.isArray(keys) || keys.length === 0) continue;
      await redisClient.del(...keys);
      removed += keys.length;
    }

    return removed;
  },

  async deleteSessionsByOrganizationId(organizationId) {
    if (!organizationId) return 0;

    let removed = 0;
    const stream = redisClient.scanStream({ match: 'session:*', count: 200 });
    for await (const keys of stream) {
      for (const key of keys) {
        const raw = await redisClient.get(key);
        if (!raw) continue;

        try {
          const session = JSON.parse(raw);
          if (Number(session.organizationId) === Number(organizationId)) {
            await redisClient.del(key);
            removed += 1;
          }
        } catch {
          // Ignore malformed values.
        }
      }
    }

    return removed;
  }
};
