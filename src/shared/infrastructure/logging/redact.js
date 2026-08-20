const REDACTED = '[REDACTED]';
const BINARY_PLACEHOLDER = '[BINARY_CONTENT_OMITTED]';
const TRUNCATE_LIMIT = 2000;
const MAX_DEPTH = 5;

const SENSITIVE_KEYS = new Set([
  'authorization',
  'cookie',
  'password',
  'currentpassword',
  'confirmpassword',
  'token',
  'otp',
  'aws_secret_access_key',
  // PHI fields (per Best Practices PDF + referral module)
  'dateofbirth',
  'last4digitsofssn',
  'ssn',
  'emergencycontactname',
  'emergencycontactphone',
  'emergencycontactrelation',
  'clinicalnotes',
  'icdcodes',
  'receivingprovideremail'
]);

const HEAVY_KEYS = ['file', 'files', 'attachment', 'attachments', 'multipart', 'buffer'];

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function maybeTruncateString(value) {
  if (typeof value !== 'string') return value;
  if (value.length <= TRUNCATE_LIMIT) return value;
  return `${value.slice(0, TRUNCATE_LIMIT)}...[TRUNCATED]`;
}

function isSensitiveKey(key) {
  const normalized = String(key || '').toLowerCase();
  if (SENSITIVE_KEYS.has(normalized)) return true;
  return normalized.includes('password') || normalized.includes('token') || normalized.includes('secret');
}

function isHeavyKey(key) {
  const normalized = String(key || '').toLowerCase();
  return HEAVY_KEYS.some((heavyKey) => normalized.includes(heavyKey));
}

function maskEmail(value) {
  if (typeof value !== 'string') return value;
  const [local, domain] = value.split('@');
  if (!local || !domain) return value;
  if (local.length <= 2) return `***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}

function maskPhone(value) {
  const raw = String(value ?? '');
  const digits = raw.replace(/\D/g, '');
  if (!digits) return value;
  const suffix = digits.slice(-4);
  return `***${suffix}`;
}

function sanitizeByKey(key, value) {
  const normalized = String(key || '').toLowerCase();
  if (normalized === 'email') return maskEmail(value);
  if (normalized.includes('phone')) return maskPhone(value);
  return value;
}

function sanitizeValue(value, key = '', depth = 0) {
  if (depth > MAX_DEPTH) return '[DEPTH_LIMIT_REACHED]';
  if (value === null || value === undefined) return value;

  if (isSensitiveKey(key)) return REDACTED;
  if (isHeavyKey(key)) return BINARY_PLACEHOLDER;

  if (Buffer.isBuffer(value)) return BINARY_PLACEHOLDER;
  if (typeof value === 'string') return maybeTruncateString(sanitizeByKey(key, value));
  if (typeof value === 'number' || typeof value === 'boolean') return sanitizeByKey(key, value);

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, key, depth + 1));
  }

  if (isObject(value)) {
    const output = {};
    for (const [childKey, childValue] of Object.entries(value)) {
      output[childKey] = sanitizeValue(childValue, childKey, depth + 1);
    }
    return output;
  }

  return maybeTruncateString(String(value));
}

export function sanitizeObject(value) {
  return sanitizeValue(value);
}

export function sanitizeHeaders(headers = {}) {
  return sanitizeValue(headers);
}
