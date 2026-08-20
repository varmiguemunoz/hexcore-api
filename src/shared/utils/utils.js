export function toNumberOrNull(value) {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  return isNaN(num) ? null : num;
}

export function toIntOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = parseInt(String(value), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function toTextOrNull(value) {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim();
  return normalized === '' ? null : normalized;
}

export function toCleanText(value) {
  return String(value || '')
    .replace(/"/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function wrapBase64(b64) {
  return b64.match(/.{1,76}/g)?.join('\r\n') || b64;
}

export function buildValidationMessage(errors) {
  if (!Array.isArray(errors) || errors.length === 0) return 'Validation failed';

  const first = errors.find((e) => e?.message || e?.field) || errors[0];
  const field = toCleanText(first?.field);
  const detail = toCleanText(first?.message || 'is invalid');

  if (!field) return `Validation failed: ${detail}`;
  if (detail.toLowerCase().includes(field.toLowerCase())) return `Validation failed: ${detail}`;
  return `Validation failed: ${field} ${detail}`;
}
