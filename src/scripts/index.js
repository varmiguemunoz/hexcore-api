import { verifyEnvVariables } from './verify.env.variables.scripts.js';
import { seedDefaultPermissions } from './seed.default.permissions.scripts.js';
import { seedDefaultStatuses } from './seed.default.statuses.scripts.js';
import { seedGlobalLookups } from './seed.global.lookups.scripts.js';
import { seedOrgCatalogs } from './seed.org.catalogs.scripts.js';
import { seedSoapTemplates } from './seed.soap.templates.scripts.js';
import { logError } from '../shared/utils/error-logger.js';
import { logger, safeError } from '../shared/infrastructure/logging/logger.js';

const startupLogger = logger.child({ module: 'startup' });

async function runStep(label, step, fn) {
  const result = await fn();
  if (!result.success) {
    startupLogger.error(`Failed: ${label}`, { operation: 'startup.event', step, message: result.message });
  } else {
    startupLogger.info(`Done: ${label}`, { operation: 'startup.event', step, ...result });
  }
  return result;
}

export async function runStartupScripts() {
  try {
    startupLogger.info('Running startup scripts', { operation: 'startup.event', step: 'start' });

    // ── 1. Verify environment variables ────────────────────────────────────────
    const { missingKeys } = await verifyEnvVariables();
    if (missingKeys.length > 0) {
      startupLogger.warn('Missing environment variables detected', {
        operation: 'startup.event',
        step: 'verify_env',
        missingKeys
      });
    } else {
      startupLogger.info('Environment variables verified', { operation: 'startup.event', step: 'verify_env' });
    }

    // ── 2. Global: Permissions ─────────────────────────────────────────────────
    await runStep('Default permissions', 'seed_permissions', seedDefaultPermissions);

    // ── 3. Global: Lookup tables (InjuryType, PracticeArea, MedicalPracticeArea, PartnerContactRole)
    await runStep('Global lookup tables', 'seed_global_lookups', seedGlobalLookups);

    // ── 4. Per-org: Lead + Case statuses ──────────────────────────────────────
    await runStep('Lead and case statuses', 'seed_statuses', seedDefaultStatuses);

    // ── 5. Per-org: ReferralSource, LeadMarketingChannel, CaseFileCategory ────
    await runStep(
      'Org catalogs (referral sources, marketing channels, file categories)',
      'seed_org_catalogs',
      seedOrgCatalogs
    );

    // ── 6. Global: SOAP templates ──────────────────────────────────────────────
    await runStep('SOAP templates', 'seed_soap_templates', seedSoapTemplates);

    startupLogger.info('Startup scripts completed', { operation: 'startup.event', step: 'completed' });

    return { success: true };
  } catch (error) {
    await logError(error);
    startupLogger.error('Startup scripts failed', {
      operation: 'startup.event',
      step: 'failed',
      error: safeError(error)
    });
    return { success: false, error: error.message };
  }
}
