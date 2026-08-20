export const HEALTH_CHECK_TIMEOUT_MS = 2000;

export function withTimeout(promise, ms, label) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${label} health check timed out after ${ms}ms`));
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timeoutId);
  });
}

async function checkPostgres(prisma) {
  await prisma.$queryRaw`SELECT 1`;
}

async function checkRedis(redisClient) {
  const result = await redisClient.ping();
  if (result !== 'PONG') {
    throw new Error(`Redis ping unexpected response: ${String(result)}`);
  }
}

export async function runDependencyChecks({ prisma, redisClient, timeoutMs = HEALTH_CHECK_TIMEOUT_MS }) {
  const checks = {
    postgres: 'unhealthy',
    redis: 'unhealthy'
  };
  const errors = {};

  await Promise.all([
    withTimeout(checkPostgres(prisma), timeoutMs, 'postgres')
      .then(() => {
        checks.postgres = 'healthy';
      })
      .catch((err) => {
        errors.postgres = err?.message || String(err);
      }),
    withTimeout(checkRedis(redisClient), timeoutMs, 'redis')
      .then(() => {
        checks.redis = 'healthy';
      })
      .catch((err) => {
        errors.redis = err?.message || String(err);
      })
  ]);

  const healthy = checks.postgres === 'healthy' && checks.redis === 'healthy';

  return {
    healthy,
    status: healthy ? 'healthy' : 'unhealthy',
    checks,
    ...(Object.keys(errors).length > 0 ? { errors } : {})
  };
}

export function buildHealthPayload(result, { message } = {}) {
  const payload = {
    status: result.status,
    timestamp: new Date().toISOString(),
    checks: result.checks
  };

  if (result.errors) {
    payload.errors = result.errors;
  }

  if (message && result.healthy) {
    payload.message = message;
  }

  return payload;
}
