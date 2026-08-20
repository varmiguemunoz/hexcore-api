const DEFAULT_SCHEMA = 'public';

const encode = (value) => encodeURIComponent(String(value ?? ''));

export function buildPrismaDatabaseUrl(env = process.env) {
  if (env.DATABASE_URL) return env.DATABASE_URL;

  const host = env.DATABASE_HOST;
  const port = env.DATABASE_PORT ?? '5432';
  const database = env.DATABASE_NAME;
  const user = env.DATABASE_USER;
  const password = env.DATABASE_PASSWORD;

  if (!host || !database || !user || password == null) return null;

  const params = new URLSearchParams({
    schema: env.DATABASE_SCHEMA ?? DEFAULT_SCHEMA
  });

  if (String(env.DATABASE_SSL ?? 'true').toLowerCase() !== 'false') {
    params.set('sslmode', 'require');
    params.set('sslaccept', 'accept_invalid_certs');
  }

  return `postgresql://${encode(user)}:${encode(password)}@${host}:${port}/${database}?${params.toString()}`;
}
