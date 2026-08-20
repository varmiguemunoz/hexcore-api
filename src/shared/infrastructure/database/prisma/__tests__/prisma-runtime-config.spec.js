import { describe, expect, it } from 'vitest';
import { buildPrismaPgSslOptions, buildPrismaRuntimeDatabaseUrl } from '../prisma-runtime-config.js';

describe('prisma runtime config', () => {
  it('removes pg/Prisma SSL URL params for the PrismaPg runtime adapter while preserving schema', () => {
    const url = buildPrismaRuntimeDatabaseUrl(
      'postgresql://user:pass@db.example.com:5432/hexcore?schema=public&sslmode=require&sslaccept=accept_invalid_certs&sslcert=/tmp/cert&sslkey=/tmp/key&sslrootcert=/tmp/ca&application_name=hexcore'
    );

    expect(url).toBe('postgresql://user:pass@db.example.com:5432/hexcore?schema=public&application_name=hexcore');
  });

  it('disables SSL when DATABASE_SSL is false', () => {
    expect(buildPrismaPgSslOptions({ DATABASE_SSL: 'false' })).toBe(false);
  });

  it('uses the configured CA certificate when the file exists', () => {
    const fileSystem = {
      existsSync: (path) => path === '/app/certs/rds-ca-bundle.pem',
      readFileSync: (path, encoding) => `${path}:${encoding}:certificate`
    };

    expect(
      buildPrismaPgSslOptions({ DATABASE_SSL: 'true', DATABASE_SSL_CA: '/app/certs/rds-ca-bundle.pem' }, fileSystem)
    ).toEqual({ ca: '/app/certs/rds-ca-bundle.pem:utf8:certificate' });
  });

  it('falls back to non-verifying SSL when no CA file is available', () => {
    const fileSystem = {
      existsSync: () => false,
      readFileSync: () => {
        throw new Error('should not read missing CA');
      }
    };

    expect(buildPrismaPgSslOptions({ DATABASE_SSL: 'true' }, fileSystem)).toEqual({ rejectUnauthorized: false });
  });
});
