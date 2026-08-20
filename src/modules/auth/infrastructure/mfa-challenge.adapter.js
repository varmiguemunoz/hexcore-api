import crypto from 'crypto';

const CHALLENGE_TTL = 5 * 60;
const ENROLLMENT_TTL = 15 * 60;
const TRUSTED_DEVICE_TTL = 30 * 24 * 60 * 60;

const pendingKey = (token) => `mfa:pending:${token}`;
const setupKey = (token) => `mfa:setup:${token}`;

export class MfaChallengeAdapter {
  constructor({ redisClient }) {
    this._redis = redisClient;
  }

  async createPendingChallenge({ userId, orgContext, cognitoRefreshToken }) {
    const token = crypto.randomUUID();
    const payload = JSON.stringify({
      type: 'challenge',
      userId,
      orgContext,
      cognitoRefreshToken
    });
    await this._redis.set(pendingKey(token), payload);
    await this._redis.expire(pendingKey(token), CHALLENGE_TTL);
    return token;
  }

  async createPendingEnrollment({ userId, orgContext, cognitoRefreshToken }) {
    const token = crypto.randomUUID();
    const payload = JSON.stringify({
      type: 'enrollment',
      userId,
      orgContext,
      cognitoRefreshToken
    });
    await this._redis.set(pendingKey(token), payload);
    await this._redis.expire(pendingKey(token), ENROLLMENT_TTL);
    return token;
  }

  async getPending(token) {
    const raw = await this._redis.get(pendingKey(token));
    if (!raw) return null;
    return JSON.parse(raw);
  }

  async deletePending(token) {
    await this._redis.del(pendingKey(token));
    await this._redis.del(setupKey(token));
  }

  async storeTotpSecret(token, encryptedSecret) {
    await this._redis.set(setupKey(token), encryptedSecret);
    await this._redis.expire(setupKey(token), ENROLLMENT_TTL);
  }

  async getTotpSecret(token) {
    return this._redis.get(setupKey(token));
  }

  async storeTrustedDevice(userId, deviceId) {
    const key = `mfa:trusted:${userId}:${deviceId}`;
    await this._redis.set(key, '1');
    await this._redis.expire(key, TRUSTED_DEVICE_TTL);
  }

  async isTrustedDevice(userId, deviceId) {
    if (!deviceId) return false;
    const key = `mfa:trusted:${userId}:${deviceId}`;
    const value = await this._redis.get(key);
    return value === '1';
  }
}
