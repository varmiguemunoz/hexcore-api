import { ENV } from '../infrastructure/config/env.js';
import { sendNotificationEmail } from '../infrastructure/email/paubox/paubox.client.js';
import { criticalServerErrorTemplate } from '../infrastructure/email/templates/email/index.js';
import { logger, safeError } from '../infrastructure/logging/logger.js';

const errorLogger = logger.child({ module: 'error-logger' });

export async function logError(error) {
  const stackLines = error?.stack?.split('\n') ?? [];
  const stackLine = stackLines[1] ?? '';
  const match = stackLine.match(/at\s+(.*):(\d+):(\d+)/);

  if (match) {
    const [, file, line, col] = match;
    errorLogger.error('Captured error in catch block', {
      operation: 'app.error',
      stage: ENV.STAGE,
      file,
      line: Number(line),
      column: Number(col),
      error: safeError(error)
    });
  } else {
    errorLogger.error('Captured error in catch block', {
      operation: 'app.error',
      stage: ENV.STAGE,
      error: safeError(error)
    });
  }

  // En non-local → email al admin
  if (ENV.APP_ENV !== 'local') {
    try {
      await sendNotificationEmail({
        from: `system@${ENV.PAUBOX_NOTIFICATIONS_DOMAIN}`,
        to: ENV.SYSTEM_ADMIN_EMAIL,
        subject: `[${ENV.STAGE}] Catch Block Error - hexcore`,
        html: criticalServerErrorTemplate(error)
      });
    } catch (emailErr) {
      errorLogger.error('Failed to send error notification email', {
        operation: 'app.error',
        stage: ENV.STAGE,
        error: safeError(emailErr)
      });
    }
  }
}
