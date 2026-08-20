import { prisma } from '../shared/infrastructure/database/prisma/prisma.client.js';
import { defaultPermissions } from '../shared/constants/permissions.js';
import { logger, safeError } from '../shared/infrastructure/logging/logger.js';

const scriptLogger = logger.child({ module: 'seed-permissions' });

export async function seedDefaultPermissions() {
  try {
    await prisma.$connect();

    for (const permission of defaultPermissions) {
      const existingPermission = await prisma.permission.findFirst({
        where: { key: permission.key }
      });

      if (!existingPermission) {
        await prisma.permission.create({
          data: permission
        });
      }
    }

    scriptLogger.info('Permissions seed completed', {
      operation: 'startup.event',
      step: 'seed_permissions',
      totalPermissions: defaultPermissions.length
    });

    return { success: true };
  } catch (error) {
    scriptLogger.error('Permissions seed failed', {
      operation: 'startup.event',
      step: 'seed_permissions',
      error: safeError(error)
    });
    return { success: false, message: error.message };
  }
}
