import { describe, expect, it } from 'vitest';
import { validateClinicCsvFieldLengths } from '../clinic-csv.validation.js';

describe('validateClinicCsvFieldLengths', () => {
  it('flags state longer than 50 chars', () => {
    const errors = validateClinicCsvFieldLengths({ state: 'x'.repeat(51) }, 2);
    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe('FIELD_TOO_LONG');
    expect(errors[0].field).toBe('state');
  });

  it('passes valid row lengths', () => {
    const errors = validateClinicCsvFieldLengths(
      {
        providerName: 'Dr. Smith',
        locationName: 'Main',
        address1: '1 Main St',
        city: 'Austin',
        state: 'TX',
        zip: '78701'
      },
      1
    );
    expect(errors).toHaveLength(0);
  });
});
