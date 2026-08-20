// src/index.js
import 'dotenv/config';
import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifyFormbody from '@fastify/formbody';
import fastifyMultipart from '@fastify/multipart';

// ── Shared infrastructure ────────────────────────────────────────────────────
import { prisma } from './shared/infrastructure/database/prisma/prisma.client.js';
import { redisClient } from './shared/infrastructure/redis/redis.client.js';
import { eventBus } from './shared/domain/domain-events.js';
import { ENV } from './shared/infrastructure/config/env.js';
import { logger, safeError } from './shared/infrastructure/logging/logger.js';
import { observabilityPlugin } from './shared/infrastructure/logging/observability.plugin.js';

// ── Shared middlewares ───────────────────────────────────────────────────────
import { errorHandler } from './shared/middlewares/error.middleware.js';
import { AppError } from './shared/errors/app.error.js';
import { createRedisFallbackRateLimitStore } from './shared/middlewares/redis-fallback-rate-limit.store.js';

// ── Modules ──────────────────────────────────────────────────────────────────

import { createAuthModule } from './modules/auth/auth.module.js';
import { createOrganizationModule } from './modules/organization/organization.module.js';
import { createPermissionModule } from './modules/permission/permission.module.js';
import { createRoleModule } from './modules/role/role.module.js';
import { createSettingsModule } from './modules/settings/settings.module.js';
import { createClinicModule } from './modules/clinic/clinic.module.js';
import { createCommonModule } from './modules/common/common.module.js';
import { createContactModule } from './modules/contact/contact.module.js';
import { createDashboardModule } from './modules/dashboard/dashboard.module.js';
import { createLeadModule } from './modules/lead/lead.module.js';
import { createNotificationModule } from './modules/notification/notification.module.js';
import { createPartnerModule } from './modules/partner/partner.module.js';
import { createUserModule } from './modules/user/user.module.js';
import { createSchedulingModule } from './modules/scheduling/scheduling.module.js';
import { createWalkinModule } from './modules/walkin/walkin.module.js';

import { createCaseModule } from './modules/case/case.module.js';
import { createSoapModule } from './modules/soap/soap.module.js';
import { createCommunicationsModule } from './modules/communications/communications.module.js';
import { createEmailAuditModule } from './modules/email-audit/email-audit.module.js';
import { createOrderModule } from './modules/order/order.module.js';

// Providers
import { createCognitoIdentityProvider } from './modules/auth/infrastructure/cognito-identity.provider.js';

// ── Startup scripts ──────────────────────────────────────────────────────────
import { runStartupScripts } from './scripts/index.js';

// ── Shared utils infrastructure ───────────────────────────────────────────────────────

import { sendNotificationEmail } from './shared/infrastructure/email/paubox/paubox.client.js';
import { emailService } from './shared/infrastructure/email/email.service.js';
import { swaggerPlugin } from './shared/infrastructure/swagger/swagger.plugin.js';
import { runDependencyChecks, buildHealthPayload } from './shared/infrastructure/health/health-check.js';

const appLogger = logger.child({ module: 'bootstrap' });

function buildServer() {
  const fastify = Fastify({
    bodyLimit: 10 * 1024 * 1024, // 10mb
    logger:
      String(ENV.OBS_LOG_ENABLED || 'true').toLowerCase() === 'true'
        ? {
            level: ENV.OBS_LOG_LEVEL || 'info'
          }
        : false,
    disableRequestLogging: true
  });

  fastify.addHook('onSend', async (_request, reply, payload) => {
    reply.headers({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache',
      Expires: '0'
    });
    return payload;
  });

  return fastify;
}

const PUBLIC_WALKIN_PATHS = new Set(['/api/v1/walkin/check-in', '/api/v1/walkin/queue']);

async function registerPlugins(fastify) {
  const allowedOrigin =
    /^(https:\/\/(app\.)?qliniq\.ai|https:\/\/app\.(dev|stage)\.qliniq\.ai|http:\/\/localhost(:\d+)?)$/;

  await fastify.register(observabilityPlugin);
  appLogger.info('Observability plugin registered', {
    operation: 'startup.event',
    step: 'register_plugins'
  });

  // ── Security headers ───────────────────────────────────────────────────────
  await fastify.register(fastifyHelmet, {
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    hsts: {
      maxAge: 31536000,
      includeSubDomains: ENV.APP_ENV === 'prod',
      preload: false
    }
  });

  await fastify.register(fastifyCors, {
    delegator: (request, callback) => {
      const path = request.url?.split('?')[0];

      if (PUBLIC_WALKIN_PATHS.has(path)) {
        return callback(null, {
          origin: '*',
          methods: ['GET', 'POST', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'X-Walkin-Token'],
          credentials: false
        });
      }

      const origin = request.headers.origin;
      if (!origin || allowedOrigin.test(origin)) {
        return callback(null, {
          origin: true,
          methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'Authorization', 'X-Walkin-Token'],
          credentials: true
        });
      }

      appLogger.warn('Blocked CORS origin', {
        operation: 'app.warning',
        module: 'cors',
        origin
      });
      callback(null, { origin: false });
    }
  });

  await fastify.register(fastifyFormbody);

  await fastify.register(fastifyMultipart, {
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB
      files: 10
    }
  });

  const RateLimitStore = createRedisFallbackRateLimitStore({
    redis: redisClient,
    fallbackMax: ENV.MAX_API_LIMIT_FALLBACK,
    nameSpace: 'hexcore-rate-limit-'
  });

  await fastify.register(fastifyRateLimit, {
    timeWindow: ENV.API_LIMIT_WINDOW,
    max: ENV.MAX_API_LIMIT,
    skipOnError: false,
    store: RateLimitStore,
    allowList: (req) => req.method === 'OPTIONS',
    errorResponseBuilder: () => new AppError('Too many requests, please try again later.', 'TOO_MANY_REQUESTS', 429)
  });
}

// ── Modules ──────────────────────────────────────────────────────────────────
async function registerModules(fastify) {
  const identityProvider = createCognitoIdentityProvider();

  const sharedDeps = {
    prisma,
    redisClient,
    eventBus,
    verifyToken: identityProvider.verifyToken
  };

  const authModule = createAuthModule(sharedDeps);
  await fastify.register(authModule.plugin, { prefix: '/api/v1/auth' });

  const organizationModule = createOrganizationModule(sharedDeps);
  await fastify.register(organizationModule.plugin, { prefix: '/api/v1/organization' });

  const emailAuditModule = createEmailAuditModule(sharedDeps);
  await fastify.register(emailAuditModule.plugin, { prefix: '/api/v1/email-audit' });

  const communicationsModule = createCommunicationsModule(sharedDeps);
  await fastify.register(communicationsModule.plugin, { prefix: '/api/v1/communications' });

  emailService.configure({
    recordNotificationEmailCmd: emailAuditModule.recordNotificationEmailCmd,
    getOrgOwnerEmailQuery: communicationsModule.getOrgOwnerEmailQuery
  });

  const permissionModule = createPermissionModule(sharedDeps);
  await fastify.register(permissionModule.plugin, { prefix: '/api/v1/permissions' });

  const roleModule = createRoleModule(sharedDeps);
  await fastify.register(roleModule.plugin, { prefix: '/api/v1/role' });

  const settingsModule = createSettingsModule(sharedDeps);
  await fastify.register(settingsModule.plugin, { prefix: '/api/v1/settings' });

  const caseModule = createCaseModule(sharedDeps);
  await fastify.register(caseModule.plugin, { prefix: '/api/v1/cases' });

  const soapModule = createSoapModule(sharedDeps);
  await fastify.register(soapModule.plugin, { prefix: '/api/v1/cases' });

  const clinicModule = createClinicModule(sharedDeps);
  await fastify.register(clinicModule.plugin, { prefix: '/api/v1/clinics' });

  const commonModule = createCommonModule(sharedDeps);
  await fastify.register(commonModule.plugin, { prefix: '/api/v1/common' });

  const contactModule = createContactModule(sharedDeps);
  await fastify.register(contactModule.plugin, { prefix: '/api/v1/contacts' });

  const dashboardModule = createDashboardModule(sharedDeps);
  await fastify.register(dashboardModule.plugin, { prefix: '/api/v1/dashboard' });

  const leadModule = createLeadModule(sharedDeps);
  await fastify.register(leadModule.plugin, { prefix: '/api/v1/leads' });

  const notificationModule = createNotificationModule({
    ...sharedDeps,
    getA2pRegistration: communicationsModule.getA2pRegistration
  });
  await fastify.register(notificationModule.plugin, { prefix: '/api/v1/notifications' });

  const userModule = createUserModule(sharedDeps);
  await fastify.register(userModule.plugin, { prefix: '/api/v1/users' });

  const partnerModule = createPartnerModule(sharedDeps);
  await fastify.register(partnerModule.plugin, { prefix: '/api/v1/partners' });

  const orderModule = createOrderModule(sharedDeps);
  await fastify.register(orderModule.plugin, { prefix: '/api/v1/orders' });

  const schedulingModule = createSchedulingModule(sharedDeps);
  await fastify.register(schedulingModule.plugin, { prefix: '/api/v1/scheduling' });

  const walkinModule = createWalkinModule(sharedDeps);
  await fastify.register(walkinModule.queuePlugin, { prefix: '/api/v1/walkin' });
  await fastify.register(walkinModule.devicePlugin, { prefix: '/api/v1/walkin-devices' });

  await fastify.register(swaggerPlugin);

  appLogger.info('All modules registered', {
    operation: 'startup.event',
    step: 'register_modules'
  });
}

function registerRoutes(fastify) {
  fastify.get('/api/v1/health/live', async (_request, reply) =>
    reply.code(200).send({
      status: 'alive',
      timestamp: new Date().toISOString()
    })
  );

  fastify.get('/api/v1/health/ready', async (_request, reply) => {
    const result = await runDependencyChecks({ prisma, redisClient });
    const statusCode = result.healthy ? 200 : 503;
    return reply.code(statusCode).send(buildHealthPayload(result));
  });

  fastify.get('/api/v1/health', async (_request, reply) => {
    const result = await runDependencyChecks({ prisma, redisClient });
    const statusCode = result.healthy ? 200 : 503;
    return reply.code(statusCode).send(
      buildHealthPayload(result, {
        message: result.healthy ? 'hexcore API is running' : undefined
      })
    );
  });

  fastify.setNotFoundHandler((request, reply) => {
    if (request.method !== 'OPTIONS') {
      appLogger.warn('Route not found', {
        operation: 'app.warning',
        requestId: request.observability?.requestId || request.headers['x-request-id'] || request.id,
        method: request.method,
        url: request.url
      });
    }
    const requestId = request.observability?.requestId || request.headers['x-request-id'] || request.id;
    reply.header('x-request-id', requestId);
    reply.code(404).send({ message: `Route ${request.method} ${request.url} not found` });
  });

  fastify.setErrorHandler(errorHandler);
}

async function pingRedis() {
  await new Promise((resolve) => {
    const timeout = setTimeout(() => {
      appLogger.warn('Redis ping timeout, continuing startup', {
        operation: 'redis.event',
        event: 'ping_timeout'
      });
      resolve();
    }, 5000);

    redisClient.ping((err, result) => {
      clearTimeout(timeout);
      if (err) {
        appLogger.warn('Redis ping failed, continuing startup', {
          operation: 'redis.event',
          event: 'ping_error',
          error: safeError(err)
        });
      } else {
        appLogger.info('Redis ping successful', {
          operation: 'redis.event',
          event: 'ping_ok',
          result
        });
      }
      resolve();
    });
  });
}

async function start() {
  const fastify = buildServer();

  appLogger.info('Server bootstrap started', {
    operation: 'startup.event',
    step: 'start'
  });

  await registerPlugins(fastify);
  registerRoutes(fastify);
  await registerModules(fastify);

  await pingRedis();

  // Retry DB connection with backoff (handles transient network issues in ECS)
  const MAX_DB_RETRIES = 5;
  for (let attempt = 1; attempt <= MAX_DB_RETRIES; attempt++) {
    try {
      appLogger.info('Prisma database connection attempt', {
        operation: 'db.event',
        event: 'connect_attempt',
        attempt,
        maxAttempts: MAX_DB_RETRIES
      });

      await prisma.$connect();
      appLogger.info('Prisma database connected', {
        operation: 'db.event',
        event: 'connected',
        attempt
      });
      break;
    } catch (err) {
      appLogger.error('Prisma database connection attempt failed', {
        operation: 'db.error',
        event: 'connect_failed',
        attempt,
        maxAttempts: MAX_DB_RETRIES,
        error: safeError(err)
      });

      if (attempt === MAX_DB_RETRIES) {
        throw err;
      }
      const delay = attempt * 5000;
      appLogger.warn('Retrying Prisma database connection', {
        operation: 'db.event',
        event: 'connect_retry',
        attempt,
        delayMs: delay
      });
      await new Promise((r) => setTimeout(r, delay));
    }
  }

  if (ENV.DB_ALTER) {
    appLogger.warn('DB_ALTER is ignored under Prisma-only bootstrap', {
      operation: 'db.event',
      event: 'db_alter_ignored',
      appEnv: ENV.APP_ENV
    });
  }

  await fastify.listen({ port: ENV.PORT || 5003, host: '0.0.0.0' });
  appLogger.info('Server listening', {
    operation: 'startup.event',
    event: 'listen',
    port: ENV.PORT || 5003,
    stage: ENV.STAGE
  });

  registerGracefulShutdown(fastify);

  const startupResult = await runStartupScripts();
  if (!startupResult.success) {
    appLogger.error('Server started with startup script errors', {
      operation: 'startup.event',
      step: 'scripts',
      startupResult
    });
  } else {
    appLogger.info('Startup scripts completed', {
      operation: 'startup.event',
      step: 'scripts'
    });
  }

  return fastify;
}

// ── Graceful shutdown ─────────────────────────────────────────
function registerGracefulShutdown(fastify) {
  const shutdown = async (signal) => {
    appLogger.info('Shutdown signal received', { operation: 'process.event', signal });
    try {
      await fastify.close();
      await prisma.$disconnect();
      redisClient.quit();
      appLogger.info('Graceful shutdown complete', { operation: 'process.event', signal });
    } catch (err) {
      appLogger.error('Error during graceful shutdown', { operation: 'process.error', error: safeError(err) });
    }
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

// ── Uncaught exception handler ───────────────────────────────
if (['dev', 'stage', 'prod'].includes(ENV.APP_ENV)) {
  process.on('uncaughtException', async (error) => {
    appLogger.fatal('Uncaught exception', {
      operation: 'process.fatal',
      event: 'uncaughtException',
      error: safeError(error)
    });

    try {
      await sendNotificationEmail({
        from: `system@${ENV.PAUBOX_NOTIFICATIONS_DOMAIN}`,
        to: ENV.SYSTEM_ADMIN_EMAIL,
        subject: `[${ENV.STAGE}] Critical Error - hexcore API`,
        html: `<pre>${error.stack}</pre>`
      });
    } catch (emailErr) {
      appLogger.error('Failed to send critical error email', {
        operation: 'process.fatal',
        event: 'critical_error_email_failed',
        error: safeError(emailErr)
      });
    }

    setTimeout(() => process.exit(1), 1000);
  });

  process.on('unhandledRejection', async (reason) => {
    const error = reason instanceof Error ? reason : new Error(String(reason));

    appLogger.fatal('Unhandled promise rejection', {
      operation: 'process.fatal',
      event: 'unhandledRejection',
      error: safeError(error)
    });
  });
}

start().catch((err) => {
  appLogger.fatal('Server failed to start', {
    operation: 'process.fatal',
    event: 'startup_failed',
    error: safeError(err)
  });
  process.exit(1);
});
