import { describe, it, expect } from 'vitest';
import { A2pRegistrationEntity } from '../a2p-registration.entity.js';

function makeReg(overrides = {}) {
  return new A2pRegistrationEntity({
    id: 1,
    organizationId: 2,
    status: 'SUBMITTING',
    isMock: false,
    campaignFailureCount: 0,
    ...overrides
  });
}

describe('A2pRegistrationEntity.assertCanRegister — retry allowlist', () => {
  it('allows registration when nothing exists yet', () => {
    expect(() => A2pRegistrationEntity.assertCanRegister(null)).not.toThrow();
  });

  it('allows retry when previous attempt is in SUBMITTING (mid-wizard failure)', () => {
    expect(() => A2pRegistrationEntity.assertCanRegister(makeReg({ status: 'SUBMITTING' }))).not.toThrow();
  });

  it('allows retry when previous attempt is DRAFT', () => {
    expect(() => A2pRegistrationEntity.assertCanRegister(makeReg({ status: 'DRAFT' }))).not.toThrow();
  });

  it('allows retry when previous attempt is FAILED (legacy)', () => {
    expect(() => A2pRegistrationEntity.assertCanRegister(makeReg({ status: 'FAILED' }))).not.toThrow();
  });

  it('allows retry when previous attempt is BRAND_FAILED', () => {
    expect(() => A2pRegistrationEntity.assertCanRegister(makeReg({ status: 'BRAND_FAILED' }))).not.toThrow();
  });

  it('blocks re-registration on ACTIVE', () => {
    expect(() => A2pRegistrationEntity.assertCanRegister(makeReg({ status: 'ACTIVE' }))).toThrow(
      /already exists with status: ACTIVE/
    );
  });

  it('blocks re-registration on PENDING_BRAND_APPROVAL', () => {
    expect(() =>
      A2pRegistrationEntity.assertCanRegister(makeReg({ status: 'PENDING_BRAND_APPROVAL' }))
    ).toThrow(/already exists with status: PENDING_BRAND_APPROVAL/);
  });

  it('allows overwriting a mock registration in any status', () => {
    expect(() =>
      A2pRegistrationEntity.assertCanRegister(makeReg({ status: 'ACTIVE', isMock: true }))
    ).not.toThrow();
  });
});
