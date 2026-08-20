import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { models } from '../../index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../../../../../..');
const prismaModelsDir = path.join(projectRoot, 'prisma', 'models');
const prismaMigrationsDir = path.join(projectRoot, 'prisma', 'migrations');
const schemaPath = path.join(projectRoot, 'prisma', 'schema.prisma');

const expectedFragmentFiles = [
  '_enums.prisma',
  'user.prisma',
  'organization.prisma',
  'permission.prisma',
  'role.prisma',
  'organization-user.prisma',
  'role-permission.prisma',
  'patient.prisma',
  'contact.prisma',
  'company.prisma',
  'partner.prisma',
  'clinic.prisma',
  'clinic-location.prisma',
  'provider.prisma',
  'appointment-type.prisma',
  'lead.prisma',
  'case.prisma',
  'appointment.prisma',
  'file.prisma',
  'activity.prisma',
  'notification.prisma',
  'treatment-provider.prisma',
  'case-sequence.prisma'
];

describe('sequelize -> prisma artifacts', () => {
  it('creates one prisma fragment per sequelize model plus shared enums', async () => {
    const fragments = await readdir(prismaModelsDir);
    expect(fragments.sort()).toEqual(expectedFragmentFiles.sort());
  });

  it('creates one prisma migration per sequelize table', async () => {
    const migrationEntries = (await readdir(prismaMigrationsDir)).filter((entry) => entry !== 'migration_lock.toml');
    expect(migrationEntries).toHaveLength(Object.keys(models).length);
  });

  it('composes a schema that contains every model block', async () => {
    const schema = await readFile(schemaPath, 'utf8');
    for (const modelName of Object.keys(models)) {
      expect(schema).toContain(`model ${modelName} {`);
    }
  });
});
