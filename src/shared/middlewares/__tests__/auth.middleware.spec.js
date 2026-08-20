import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import { createAuthMiddleware } from '../auth.middleware.js';

vi.mock('jsonwebtoken');
vi.mock('../../infrastructure/config/env.js', () => ({
  ENV: { JWT_SECRET_KEY: 'test-secret' }
}));

describe('createAuthMiddleware', () => {
  const redisData = { cognitoUser: { sub: 'abc123' }, userId: 1 };
  const decodedKey = { key: 'session:1' };

  let redisClient;
  let verifyToken;
  let middleware;

  beforeEach(() => {
    redisClient = { get: vi.fn() };
    verifyToken = vi.fn().mockResolvedValue(undefined);
    middleware = createAuthMiddleware({ redisClient, verifyToken });
    vi.clearAllMocks();
    // Re-assign after clear so mocks are fresh but still assigned
    redisClient.get = vi.fn().mockResolvedValue(JSON.stringify(redisData));
    verifyToken = vi.fn().mockResolvedValue(undefined);
    middleware = createAuthMiddleware({ redisClient, verifyToken });
  });

  it('throws InternalServerError when verifyToken is missing', () => {
    expect(() => createAuthMiddleware({ redisClient })).toThrowError('verifyToken must be a function');
  });

  it('throws UnauthorizedError when authorization header is missing', async () => {
    const request = { headers: {} };
    await expect(middleware(request, {})).rejects.toMatchObject({ message: 'Login required' });
  });

  it('throws UnauthorizedError when JWT is invalid', async () => {
    jwt.verify.mockImplementation(() => {
      throw new Error('invalid');
    });
    const request = { headers: { authorization: 'Bearer bad-token' } };
    await expect(middleware(request, {})).rejects.toMatchObject({ message: 'Login required' });
  });

  it('throws UnauthorizedError when redis session is missing', async () => {
    jwt.verify.mockReturnValue(decodedKey);
    redisClient.get.mockResolvedValue(null);
    const request = { headers: { authorization: 'Bearer valid-token' } };
    await expect(middleware(request, {})).rejects.toMatchObject({ message: 'Login required' });
  });

  it('throws UnauthorizedError when verifyToken rejects', async () => {
    jwt.verify.mockReturnValue(decodedKey);
    verifyToken = vi.fn().mockRejectedValue(new Error('token expired'));
    middleware = createAuthMiddleware({ redisClient, verifyToken });
    const request = { headers: { authorization: 'Bearer valid-token' } };
    await expect(middleware(request, {})).rejects.toMatchObject({ message: 'Login required' });
  });

  it('sets request.redisData when token and session are valid', async () => {
    jwt.verify.mockReturnValue(decodedKey);
    const request = { headers: { authorization: 'Bearer valid-token' } };
    await middleware(request, {});
    expect(verifyToken).toHaveBeenCalledWith(redisData.cognitoUser);
    expect(request.redisData).toMatchObject({ ...redisData, key: decodedKey.key });
  });

  it('accepts raw token without Bearer prefix', async () => {
    jwt.verify.mockReturnValue(decodedKey);
    const request = { headers: { authorization: 'raw-token' } };
    await middleware(request, {});
    expect(request.redisData).toBeDefined();
  });
});
