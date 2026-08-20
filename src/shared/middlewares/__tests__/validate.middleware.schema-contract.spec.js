import { describe, expect, it } from 'vitest';
import Joi from 'joi';
import { validate } from '../validate.middleware.js';

const makeReply = () => ({});

describe('validate middleware schema contract', () => {
  it('rejects unknown request fields instead of stripping them', async () => {
    const middleware = validate(Joi.object({ email: Joi.string().email().required() }));
    const request = { method: 'POST', body: { email: 'user@example.com', active: true } };

    await expect(middleware(request, makeReply())).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});
