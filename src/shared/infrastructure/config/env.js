try {
  await import('dotenv/config');
} catch {
  // dotenv not available in this context — env vars already in process.env
}

export const ENV = {
  // ── App ────────────────────────────────────────────────────────────────────
  APP_ENV: process.env.APP_ENV ?? 'local',
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  STAGE: process.env.APP_ENV ?? 'local',
  PORT: parseInt(process.env.PORT) ?? 5003,
  FRONTEND_URL: process.env.FRONTEND_URL ?? 'http://localhost:3001',
  APP_BASE_URL: process.env.APP_BASE_URL ?? 'http://localhost:5003',
  SYSTEM_ADMIN_EMAIL: process.env.SYSTEM_ADMIN_EMAIL ?? '',
  STATIC_MAX_AGE: process.env.STATIC_MAX_AGE ?? '1d',
  LOGGING: process.env.LOGGING ?? 'false',
  OBS_LOG_ENABLED: process.env.OBS_LOG_ENABLED ?? 'true',
  OBS_LOG_LEVEL: process.env.OBS_LOG_LEVEL ?? 'info',
  OBS_LOG_PRETTY: process.env.OBS_LOG_PRETTY ?? 'false',
  OBS_LOG_SQL: process.env.OBS_LOG_SQL ?? 'false',
  OBS_LOG_REQUEST_BODY: process.env.OBS_LOG_REQUEST_BODY ?? 'false',
  OBS_LOG_RESPONSE_BODY: process.env.OBS_LOG_RESPONSE_BODY ?? 'false',

  // ── Database ───────────────────────────────────────────────────────────────
  DATABASE_NAME: process.env.DATABASE_NAME,
  DATABASE_USER: process.env.DATABASE_USER,
  DATABASE_PASSWORD: process.env.DATABASE_PASSWORD,
  DATABASE_HOST: process.env.DATABASE_HOST,
  DATABASE_PORT: parseInt(process.env.DATABASE_PORT) ?? 5432,
  DIALECT: process.env.DIALECT ?? 'postgres',
  DB_ALTER: process.env.DB_ALTER === 'true',
  DATABASE_SSL: process.env.DATABASE_SSL ?? 'true',
  DATABASE_SSL_CA: process.env.DATABASE_SSL_CA ?? '/app/certs/rds-ca-bundle.pem',

  DATABASE_POOL_MAX: parseInt(process.env.DATABASE_POOL_MAX) || 10,
  DATABASE_IDLE_TIMEOUT_MS: parseInt(process.env.DATABASE_IDLE_TIMEOUT_MS) || 10000,
  DATABASE_CONNECTION_TIMEOUT_MS: parseInt(process.env.DATABASE_CONNECTION_TIMEOUT_MS) || 5000,

  // ── Redis ──────────────────────────────────────────────────────────────────
  REDIS_HOST: process.env.REDIS_HOST ?? 'localhost',
  REDIS_PORT: parseInt(process.env.REDIS_PORT) ?? 6379,
  REDIS_TLS: process.env.REDIS_TLS ?? 'false',
  CACHE_TTL_SECONDS: parseInt(process.env.CACHE_TTL_SECONDS, 10) || 60,

  // ── BullMQ ─────────────────────────────────────────────────────────────────
  BULLMQ_CONCURRENCY_EMAIL: parseInt(process.env.BULLMQ_CONCURRENCY_EMAIL) || 5,
  BULLMQ_CONCURRENCY_S3: parseInt(process.env.BULLMQ_CONCURRENCY_S3) || 3,
  BULLMQ_CONCURRENCY_A2P_BRAND_POLL: parseInt(process.env.BULLMQ_CONCURRENCY_A2P_BRAND_POLL) || 1,
  BULLMQ_CONCURRENCY_EMAIL_RECONCILIATION: parseInt(process.env.BULLMQ_CONCURRENCY_EMAIL_RECONCILIATION) || 2,

  // ── JWT ────────────────────────────────────────────────────────────────────
  JWT_SECRET_KEY: process.env.JWT_SECRET_KEY,

  // ── AWS ────────────────────────────────────────────────────────────────────
  AWS_REGION: process.env.AWS_REGION,
  AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
  AWS_BUCKET_NAME: process.env.S3_BUCKET_NAME,

  // ── Cognito ────────────────────────────────────────────────────────────────
  AWS_COGNITO_USER_POOL_ID: process.env.AWS_COGNITO_USER_POOL_ID,
  AWS_COGNITO_CLIENT_ID: process.env.AWS_COGNITO_CLIENT_ID,
  AWS_COGNITO_CLIENT_SECRET: process.env.AWS_COGNITO_CLIENT_SECRET,

  // ── SendGrid ───────────────────────────────────────────────────────────────
  SENDGRID_API_KEY: process.env.SENDGRID_API_KEY,
  FROM_EMAIL: process.env.FROM_EMAIL,

  // ── Twilio SMS ─────────────────────────────────────────────────────────────
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
  TWILIO_FROM_NUMBER: process.env.TWILIO_FROM_NUMBER,
  TWILIO_VALIDATE_SIGNATURE: process.env.TWILIO_VALIDATE_SIGNATURE !== 'false',
  BULLMQ_CONCURRENCY_SMS: parseInt(process.env.BULLMQ_CONCURRENCY_SMS) || 3,
  BULLMQ_CONCURRENCY_SMS_INBOUND: parseInt(process.env.BULLMQ_CONCURRENCY_SMS_INBOUND) || 5,
  BULLMQ_CONCURRENCY_SMS_STATUS_CALLBACK: parseInt(process.env.BULLMQ_CONCURRENCY_SMS_STATUS_CALLBACK) || 5,
  BULLMQ_CONCURRENCY_CALL_STATUS: parseInt(process.env.BULLMQ_CONCURRENCY_CALL_STATUS) || 5,
  BULLMQ_CONCURRENCY_MMS_FETCH: parseInt(process.env.BULLMQ_CONCURRENCY_MMS_FETCH) || 3,

  // ── Twilio A2P 10DLC ────────────────────────────────────────────────────────
  TWILIO_PRIMARY_CUSTOMER_PROFILE_SID: process.env.TWILIO_PRIMARY_CUSTOMER_PROFILE_SID,
  TWILIO_MONITORING_EMAIL: process.env.TWILIO_MONITORING_EMAIL,

  // ── Paubox ─────────────────────────────────────────────────────────────────
  PAUBOX_ORDERS_DOMAIN: process.env.PAUBOX_ORDERS_DOMAIN ?? 'orders.qliniq.ai',
  PAUBOX_NOTIFICATIONS_DOMAIN: process.env.PAUBOX_NOTIFICATIONS_DOMAIN ?? 'notifications.qliniq.ai',
  PAUBOX_NOTIFICATIONS_SENDER_NAME: process.env.PAUBOX_NOTIFICATIONS_SENDER_NAME ?? 'Qliniq',
  PAUBOX_NOTIFICATIONS_API_KEY: process.env.PAUBOX_NOTIFICATIONS_API_KEY ?? '',
  PAUBOX_NOTIFICATIONS_USERNAME: process.env.PAUBOX_NOTIFICATIONS_USERNAME ?? '',
  PAUBOX_ORDERS_API_KEY: process.env.PAUBOX_ORDERS_API_KEY ?? '',
  PAUBOX_ORDERS_USERNAME: process.env.PAUBOX_ORDERS_USERNAME ?? '',
  PAUBOX_WEBHOOK_SECRET: process.env.PAUBOX_WEBHOOK_SECRET ?? '',

  // ── Rate limit ─────────────────────────────────────────────────────────────
  API_LIMIT_WINDOW: parseInt(process.env.API_LIMIT_WINDOW, 10) || 15 * 60 * 1000,
  MAX_API_LIMIT: parseInt(process.env.MAX_API_LIMIT, 10) || 100,
  /** Stricter per-process limit when Redis is unavailable (see docs/RUNBOOK.md). */
  MAX_API_LIMIT_FALLBACK: parseInt(process.env.MAX_API_LIMIT_FALLBACK, 10) || 30,

  // ── Dev super-admin bypass (local only) ───────────────────────────────────
  SUPER_ADMIN_TOKEN: process.env.SUPER_ADMIN_TOKEN ?? '',
  SUPER_ADMIN_USER_ID: parseInt(process.env.SUPER_ADMIN_USER_ID) || null,
  SUPER_ADMIN_ORG_ID: parseInt(process.env.SUPER_ADMIN_ORG_ID) || null
};
