import { describe, it, expect } from 'vitest';
import { A2pRegistrationEntity } from '../a2p-registration.entity.js';

function makeReg(overrides = {}) {
  return new A2pRegistrationEntity({
    id: 1,
    organizationId: 2,
    status: 'ACTIVE',
    brandStatus: 'APPROVED',
    brandSid: 'BN-real',
    campaignStatus: 'VERIFIED',
    campaignSid: 'QE-real',
    messagingServiceSid: 'MG-real',
    phoneNumber: '+15551234567',
    isMock: false,
    campaignFailureCount: 0,
    ...overrides
  });
}

describe('A2pRegistrationEntity.assertCanSendSms — strict gate (kept for other consumers)', () => {
  it('passes when registration is fully verified', () => {
    expect(() => A2pRegistrationEntity.assertCanSendSms(makeReg())).not.toThrow();
  });

  it('throws when no registration', () => {
    expect(() => A2pRegistrationEntity.assertCanSendSms(null)).toThrow(/No registration found/);
  });

  it('throws when registration is mock', () => {
    expect(() => A2pRegistrationEntity.assertCanSendSms(makeReg({ isMock: true }))).toThrow(/mock A2P/);
  });

  it('throws when brand failed', () => {
    expect(() => A2pRegistrationEntity.assertCanSendSms(makeReg({ status: 'BRAND_FAILED' }))).toThrow(
      /brand registration was rejected/
    );
  });

  it('throws when campaign failed', () => {
    expect(() => A2pRegistrationEntity.assertCanSendSms(makeReg({ status: 'CAMPAIGN_FAILED' }))).toThrow(
      /campaign registration was rejected/
    );
  });

  it('throws when campaign not VERIFIED', () => {
    expect(() =>
      A2pRegistrationEntity.assertCanSendSms(makeReg({ campaignStatus: null }))
    ).toThrow(/pending carrier verification/);
  });
});

describe('A2pRegistrationEntity.assertCanAttemptSend — minimum technical check', () => {
  it('passes when registration has a messagingServiceSid, regardless of A2P state', () => {
    expect(() => A2pRegistrationEntity.assertCanAttemptSend(makeReg())).not.toThrow();
  });

  it('passes when campaign is not VERIFIED (pending)', () => {
    expect(() =>
      A2pRegistrationEntity.assertCanAttemptSend(makeReg({ campaignStatus: null }))
    ).not.toThrow();
  });

  it('passes when status is CAMPAIGN_FAILED', () => {
    expect(() =>
      A2pRegistrationEntity.assertCanAttemptSend(makeReg({ status: 'CAMPAIGN_FAILED' }))
    ).not.toThrow();
  });

  it('passes when status is BRAND_FAILED', () => {
    expect(() =>
      A2pRegistrationEntity.assertCanAttemptSend(makeReg({ status: 'BRAND_FAILED' }))
    ).not.toThrow();
  });

  it('passes for mock registration', () => {
    expect(() =>
      A2pRegistrationEntity.assertCanAttemptSend(makeReg({ isMock: true }))
    ).not.toThrow();
  });

  it('passes when brand is still pending', () => {
    expect(() =>
      A2pRegistrationEntity.assertCanAttemptSend(makeReg({ status: 'DRAFT', brandStatus: null }))
    ).not.toThrow();
  });

  it('throws when no registration', () => {
    expect(() => A2pRegistrationEntity.assertCanAttemptSend(null)).toThrow(/requires an A2P registration/);
  });

  it('throws when messagingServiceSid is missing', () => {
    expect(() =>
      A2pRegistrationEntity.assertCanAttemptSend(makeReg({ messagingServiceSid: null }))
    ).toThrow(/no messaging service is associated/);
  });
});
