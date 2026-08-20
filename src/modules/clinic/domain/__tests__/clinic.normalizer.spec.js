import { describe, expect, it } from 'vitest';

import {
  normalizeClinicBusinessHours,
  normalizeClinicLocationType,
  normalizeClinicPersistFields
} from '../clinic.normalizer.js';
import { InvalidClinicLocationTypeError } from '../clinic.errors.js';

describe('clinic.normalizer', () => {
  it('maps legacy location type values to enum codes', () => {
    expect(normalizeClinicLocationType('owned-clinic')).toBe('owned');
    expect(normalizeClinicLocationType('affiliated')).toBe('affiliated');
  });

  it('throws typed error for invalid location type', () => {
    expect(() => normalizeClinicLocationType('Hospital')).toThrow(InvalidClinicLocationTypeError);
  });

  it('wraps string hours in preset JSON', () => {
    expect(normalizeClinicBusinessHours('mon-fri-9-6')).toEqual({ preset: 'mon-fri-9-6' });
  });

  it('passes through object hours', () => {
    const hours = { mon: { enabled: true, shifts: [{ start: '09:00', end: '18:00' }] } };
    expect(normalizeClinicBusinessHours(hours)).toEqual(hours);
  });

  it('normalizes persist fields together', () => {
    expect(
      normalizeClinicPersistFields({
        locationType: 'affiliated-clinic',
        hours: 'mon-fri-9-6'
      })
    ).toEqual({
      locationType: 'affiliated',
      hours: { preset: 'mon-fri-9-6' }
    });
  });
});
