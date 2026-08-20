import { describe, expect, it } from 'vitest';
import { formatPartnerPrimaryAddress, parsePartnerPrimaryAddress } from '../parse-partner-primary-address.js';

describe('parsePartnerPrimaryAddress', () => {
  it('parses multiline address into structured fields', () => {
    const result = parsePartnerPrimaryAddress('789 Legal Blvd\nSuite 200\nMiami, FL 33101');
    expect(result).toEqual({
      addressLine1: '789 Legal Blvd',
      addressLine2: 'Suite 200',
      city: 'Miami',
      state: 'FL',
      zipCode: '33101'
    });
  });

  it('formats structured fields back to primaryAddress', () => {
    const formatted = formatPartnerPrimaryAddress({
      addressLine1: '789 Legal Blvd',
      addressLine2: 'Suite 200',
      city: 'Miami',
      state: 'FL',
      zipCode: '33101'
    });
    expect(formatted).toContain('789 Legal Blvd');
    expect(formatted).toContain('Miami, FL, 33101');
  });
});
