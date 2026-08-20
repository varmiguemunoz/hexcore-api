import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { buildPrismaDatabaseUrl } from './src/shared/infrastructure/database/prisma/build-prisma-database-url.js';

const isPrismaGenerate = process.argv.some((arg) => arg === 'generate');
const prismaGeneratePlaceholderUrl = 'postgresql://build:build@localhost:5432/build?schema=public';
const datasourceUrl = buildPrismaDatabaseUrl() ?? (isPrismaGenerate ? prismaGeneratePlaceholderUrl : null);

if (!datasourceUrl) {
  throw new Error(
    'Prisma requires DATABASE_URL or DATABASE_HOST/DATABASE_PORT/DATABASE_NAME/DATABASE_USER/DATABASE_PASSWORD.'
  );
}

export default defineConfig({
  schema: 'src/shared/infrastructure/database/prisma/schema.prisma',
  migrations: {
    path: 'src/shared/infrastructure/database/prisma/migrations'
  },
  datasource: {
    url: datasourceUrl
  }
});
