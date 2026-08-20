import { describe, expect, it } from 'vitest';
import { buildPrismaDatabaseUrl } from '../build-prisma-database-url.js';

describe('buildPrismaDatabaseUrl', () => {
  it('returns DATABASE_URL when it already exists', () => {
    expect(buildPrismaDatabaseUrl({ DATABASE_URL: 'postgresql://example' })).toBe('postgresql://example');
  });

  it('builds a postgres url from discrete env vars', () => {
    const url = buildPrismaDatabaseUrl({
      DATABASE_HOST: 'localhost',
      DATABASE_PORT: '5432',
      DATABASE_NAME: 'hexcore',
      DATABASE_USER: 'postgres',
      DATABASE_PASSWORD: 'secret',
      DATABASE_SSL: 'true'
    });

    expect(url).toBe(
      'postgresql://postgres:secret@localhost:5432/hexcore?schema=public&sslmode=require&sslaccept=accept_invalid_certs'
    );
  });

  it('returns null when the required pieces are missing', () => {
    expect(buildPrismaDatabaseUrl({ DATABASE_HOST: 'localhost' })).toBeNull();
  });
});
