import { ENV } from '../shared/infrastructure/config/env.js';
import { requiredEnvKeys } from '../shared/constants/env-keys.js';
import { logger } from '../shared/infrastructure/logging/logger.js';

const verifyLogger = logger.child({ module: 'verify-env' });

const isMissing = (value) =>
  value === undefined || value === null || value === '' || (typeof value === 'number' && Number.isNaN(value));

export async function verifyEnvVariables() {
  const missingKeys = requiredEnvKeys.filter((key) => isMissing(ENV[key]));
  const extraKeys = Object.keys(ENV).filter((key) => !requiredEnvKeys.includes(key));

  if (missingKeys.length > 0) {
    verifyLogger.warn('Missing environment variables', {
      operation: 'startup.event',
      step: 'verify_env',
      missingKeys
    });
  } else {
    verifyLogger.info('Environment validation succeeded', {
      operation: 'startup.event',
      step: 'verify_env'
    });
  }

  return { missingKeys, extraKeys };
}
