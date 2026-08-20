import { describe, expect, it } from 'vitest';
import {
  clinicDisplayName,
  treatmentProviderRelation,
  treatmentProviderRelationForCreate
} from '../case-treatment.helpers.js';

describe('case-treatment.helpers', () => {
  it('clinicDisplayName uses providerName then locationName', () => {
    expect(clinicDisplayName({ providerName: 'Dr. A', locationName: 'Clinic B' })).toBe('Dr. A');
    expect(clinicDisplayName({ locationName: 'Clinic B' })).toBe('Clinic B');
    expect(clinicDisplayName(null)).toBeNull();
  });

  describe('treatmentProviderRelation', () => {
    it('omits relation when treatmentProviderId is not in payload', () => {
      expect(treatmentProviderRelation({ treatmentType: 'PT' })).toEqual({});
    });

    it('connects clinic when treatmentProviderId is set', () => {
      expect(treatmentProviderRelation({ treatmentProviderId: 2 })).toEqual({
        treatmentProvider: { connect: { id: 2 } }
      });
    });

    it('disconnects clinic when treatmentProviderId is explicitly null', () => {
      expect(treatmentProviderRelation({ treatmentProviderId: null })).toEqual({
        treatmentProvider: { disconnect: true }
      });
    });
  });

  describe('treatmentProviderRelationForCreate', () => {
    it('omits relation when treatmentProviderId is not in payload', () => {
      expect(treatmentProviderRelationForCreate({ treatmentType: 'PT' })).toEqual({});
    });

    it('connects clinic when treatmentProviderId is set', () => {
      expect(treatmentProviderRelationForCreate({ treatmentProviderId: 2 })).toEqual({
        treatmentProvider: { connect: { id: 2 } }
      });
    });

    it('omits relation when treatmentProviderId is explicitly null', () => {
      expect(treatmentProviderRelationForCreate({ treatmentProviderId: null })).toEqual({});
    });
  });
});
