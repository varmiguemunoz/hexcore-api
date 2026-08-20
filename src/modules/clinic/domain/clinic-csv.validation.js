/** Max lengths aligned with `clinic.validation.js` / Prisma column sizes. */
const FIELD_MAX = {
  providerName: 255,
  hours: 500,
  phone: 20,
  email: 255,
  note: 2000,
  locationName: 255,
  address1: 255,
  address2: 255,
  city: 100,
  state: 50,
  zip: 20,
  country: 2
};

const FIELD_MIN = {
  locationName: 2,
  address1: 2,
  state: 2
};

export function validateClinicCsvFieldLengths(row, rowNumber) {
  const errors = [];

  for (const [field, max] of Object.entries(FIELD_MAX)) {
    const value = row[field];
    if (value === undefined || value === null || value === '') continue;
    const text = String(value).trim();
    if (text.length > max) {
      errors.push({
        row: rowNumber,
        field,
        code: 'FIELD_TOO_LONG',
        message: `${field} must be at most ${max} characters (got ${text.length})`
      });
    }
  }

  for (const [field, min] of Object.entries(FIELD_MIN)) {
    const value = row[field];
    if (value === undefined || value === null || value === '') continue;
    const text = String(value).trim();
    if (text.length < min) {
      errors.push({
        row: rowNumber,
        field,
        code: 'FIELD_TOO_SHORT',
        message: `${field} must be at least ${min} characters`
      });
    }
  }

  return errors;
}
