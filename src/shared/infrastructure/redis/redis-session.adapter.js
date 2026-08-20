import { redisClient } from './redis.client.js';
import { NotFoundError } from '../../errors/app.error.js';

export const redisSession = {
  async set(obj) {
    const { key, expiry, ...newData } = obj;

    const existing = await redisClient.get(key);
    const dataToStore = existing ? { ...JSON.parse(existing), ...newData, key } : { key, ...newData };

    await redisClient.set(key, JSON.stringify(dataToStore));
    await redisClient.expire(key, expiry);
  },

  async get(key) {
    const raw = await redisClient.get(key);
    if (!raw) throw new NotFoundError(`Session not found for key: ${key}`);
    return JSON.parse(raw);
  },

  async del(key) {
    await redisClient.del(key);
  }
};
