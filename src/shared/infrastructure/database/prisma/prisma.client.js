import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';
import { ENV } from '../../config/env.js';
import { buildPrismaDatabaseUrl } from './build-prisma-database-url.js';
import { buildPrismaPgSslOptions, buildPrismaRuntimeDatabaseUrl } from './prisma-runtime-config.js';
import { softDeleteExtension } from './soft-delete.extension.js';

const datasourceUrl = buildPrismaDatabaseUrl({
  ...process.env,
  DATABASE_NAME: process.env.DATABASE_NAME ?? ENV.DATABASE_NAME,
  DATABASE_USER: process.env.DATABASE_USER ?? ENV.DATABASE_USER,
  DATABASE_PASSWORD: process.env.DATABASE_PASSWORD ?? ENV.DATABASE_PASSWORD,
  DATABASE_HOST: process.env.DATABASE_HOST ?? ENV.DATABASE_HOST,
  DATABASE_PORT: process.env.DATABASE_PORT ?? String(ENV.DATABASE_PORT),
  DATABASE_SSL: process.env.DATABASE_SSL ?? ENV.DATABASE_SSL
});

if (!datasourceUrl) {
  throw new Error(
    'Prisma client requires DATABASE_URL or DATABASE_HOST/DATABASE_PORT/DATABASE_NAME/DATABASE_USER/DATABASE_PASSWORD.'
  );
}

const runtimeDatasourceUrl = buildPrismaRuntimeDatabaseUrl(datasourceUrl);
const ssl = buildPrismaPgSslOptions({
  ...process.env,
  DATABASE_SSL: process.env.DATABASE_SSL ?? ENV.DATABASE_SSL,
  DATABASE_SSL_CA: process.env.DATABASE_SSL_CA ?? ENV.DATABASE_SSL_CA
});

const globalForPrisma = globalThis;
const prismaAdapter = new PrismaPg({
  connectionString: runtimeDatasourceUrl,
  ssl,
  max: ENV.DATABASE_POOL_MAX,
  idleTimeoutMillis: ENV.DATABASE_IDLE_TIMEOUT_MS,
  connectionTimeoutMillis: ENV.DATABASE_CONNECTION_TIMEOUT_MS
});

export const prisma =
  globalForPrisma.__hexcorePrisma ??
  new PrismaClient({
    adapter: prismaAdapter
  }).$extends(softDeleteExtension);

if (ENV.APP_ENV !== 'prod') {
  globalForPrisma.__hexcorePrisma = prisma;
}
