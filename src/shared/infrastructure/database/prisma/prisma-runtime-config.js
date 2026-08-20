import fs from 'node:fs';

const RUNTIME_SSL_URL_PARAMS = ['sslmode', 'sslaccept', 'sslcert', 'sslkey', 'sslrootcert'];

export function buildPrismaRuntimeDatabaseUrl(databaseUrl) {
  if (!databaseUrl) return databaseUrl;

  try {
    const url = new URL(databaseUrl);
    let changed = false;

    for (const param of RUNTIME_SSL_URL_PARAMS) {
      if (url.searchParams.has(param)) {
        url.searchParams.delete(param);
        changed = true;
      }
    }

    return changed ? url.toString() : databaseUrl;
  } catch {
    return databaseUrl;
  }
}

export function buildPrismaPgSslOptions(env = process.env, fileSystem = fs) {
  const sslEnabled = String(env.DATABASE_SSL ?? 'true').toLowerCase() !== 'false';
  if (!sslEnabled) return false;

  const caPath = env.DATABASE_SSL_CA;
  if (caPath && fileSystem.existsSync(caPath)) {
    return { ca: fileSystem.readFileSync(caPath, 'utf8') };
  }

  return { rejectUnauthorized: false };
}
