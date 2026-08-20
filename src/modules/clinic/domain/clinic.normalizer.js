import { InvalidClinicLocationTypeError } from './clinic.errors.js';

const LOCATION_TYPE_MAP = {
  owned: 'owned',
  affiliated: 'affiliated',
  'owned-clinic': 'owned',
  'affiliated-clinic': 'affiliated'
};

export function isAllowedClinicLocationTypeInput(value) {
  if (value === undefined || value === null || value === '') return false;
  const raw = String(value).trim();
  return Boolean(LOCATION_TYPE_MAP[raw] ?? LOCATION_TYPE_MAP[raw.toLowerCase()]);
}

export function normalizeClinicLocationType(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const raw = String(value).trim();
  const mapped = LOCATION_TYPE_MAP[raw] ?? LOCATION_TYPE_MAP[raw.toLowerCase()];
  if (!mapped) {
    throw new InvalidClinicLocationTypeError(value);
  }
  return mapped;
}

export function normalizeClinicBusinessHours(hours) {
  if (hours === undefined) return undefined;
  if (hours === null || hours === '') return null;
  if (typeof hours === 'object' && !Array.isArray(hours)) return hours;
  return { preset: String(hours).trim() };
}

export function normalizeClinicPersistFields(fields) {
  const out = { ...fields };

  if (out.locationType !== undefined) {
    out.locationType = normalizeClinicLocationType(out.locationType);
  }
  if (out.hours !== undefined) {
    out.hours = normalizeClinicBusinessHours(out.hours);
  }

  return out;
}
