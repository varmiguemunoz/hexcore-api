import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSmsService } from '../sms.service.js';

vi.mock('../templates/index.js', () => ({
  smsTemplates: {
    'walkin.called': (payload) => ({ body: `Hi ${payload.recipientName ?? 'patient'}, you're up.` })
  }
}));

vi.mock('../../logging/logger.js', () => {
  const child = () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() });
  return { logger: { child } };
});

describe('SmsService — A2P gate', () => {
  let smsQueue;
  let canSendSms;
  let getDndStatus;
  let service;

  const baseArgs = {
    to: '+15551234567',
    eventName: 'walkin.called',
    payload: { organizationId: 1, recipientName: 'Alice', recipientPhone: '+15551234567' }
  };

  beforeEach(() => {
    smsQueue = { add: vi.fn().mockResolvedValue(undefined) };
    canSendSms = vi.fn();
    getDndStatus = vi.fn().mockResolvedValue(false);
    service = createSmsService({ smsQueue, canSendSms, getDndStatus });
  });

  it('skips when no template exists for eventName', async () => {
    await service.send({ to: '+15551234567', eventName: 'unknown.event', payload: { organizationId: 1 } });
    expect(smsQueue.add).not.toHaveBeenCalled();
    expect(canSendSms).not.toHaveBeenCalled();
  });

  it('skips when to is empty', async () => {
    await service.send({ ...baseArgs, to: '' });
    expect(smsQueue.add).not.toHaveBeenCalled();
    expect(canSendSms).not.toHaveBeenCalled();
  });

  it('skips when canSendSms callback is not configured', async () => {
    service = createSmsService({ smsQueue, canSendSms: null, getDndStatus });
    await service.send(baseArgs);
    expect(smsQueue.add).not.toHaveBeenCalled();
  });

  it('skips when payload has no organizationId', async () => {
    await service.send({ ...baseArgs, payload: { recipientPhone: '+15551234567' } });
    expect(smsQueue.add).not.toHaveBeenCalled();
    expect(canSendSms).not.toHaveBeenCalled();
  });

  it('skips when A2P gate rejects (no registration)', async () => {
    canSendSms.mockResolvedValue({ ok: false, reason: 'SMS sending requires a completed A2P 10DLC brand and campaign registration.' });
    await service.send(baseArgs);
    expect(canSendSms).toHaveBeenCalledWith(1);
    expect(smsQueue.add).not.toHaveBeenCalled();
  });

  it('skips when A2P gate rejects (mock registration)', async () => {
    canSendSms.mockResolvedValue({ ok: false, reason: 'SMS sending is not available for mock A2P registrations.' });
    await service.send(baseArgs);
    expect(smsQueue.add).not.toHaveBeenCalled();
  });

  it('skips when A2P gate rejects (brand failed)', async () => {
    canSendSms.mockResolvedValue({ ok: false, reason: 'SMS sending is blocked: the A2P brand registration was rejected by the carrier.' });
    await service.send(baseArgs);
    expect(smsQueue.add).not.toHaveBeenCalled();
  });

  it('skips when A2P gate rejects (campaign failed)', async () => {
    canSendSms.mockResolvedValue({ ok: false, reason: 'SMS sending is blocked: the A2P campaign registration was rejected by the carrier.' });
    await service.send(baseArgs);
    expect(smsQueue.add).not.toHaveBeenCalled();
  });

  it('skips when A2P gate rejects (campaign not VERIFIED)', async () => {
    canSendSms.mockResolvedValue({ ok: false, reason: 'SMS sending is blocked: the A2P campaign is still pending carrier verification.' });
    await service.send(baseArgs);
    expect(smsQueue.add).not.toHaveBeenCalled();
  });

  it('skips when contact has DND for sms', async () => {
    canSendSms.mockResolvedValue({ ok: true, messagingServiceSid: 'MG-abc' });
    getDndStatus.mockResolvedValue(true);
    await service.send(baseArgs);
    expect(getDndStatus).toHaveBeenCalledWith(1, '+15551234567');
    expect(smsQueue.add).not.toHaveBeenCalled();
  });

  it('enqueues when A2P gate passes and contact not DND', async () => {
    canSendSms.mockResolvedValue({ ok: true, messagingServiceSid: 'MG-abc' });
    await service.send(baseArgs);
    expect(smsQueue.add).toHaveBeenCalledWith({
      to: '+15551234567',
      body: `Hi Alice, you're up.`,
      messagingServiceSid: 'MG-abc'
    });
  });

  it('proceeds when getDndStatus throws (warns but does not block)', async () => {
    canSendSms.mockResolvedValue({ ok: true, messagingServiceSid: 'MG-abc' });
    getDndStatus.mockRejectedValue(new Error('redis timeout'));
    await service.send(baseArgs);
    expect(smsQueue.add).toHaveBeenCalledOnce();
  });

  it('handles undefined gate result as rejection (defensive)', async () => {
    canSendSms.mockResolvedValue(undefined);
    await service.send(baseArgs);
    expect(smsQueue.add).not.toHaveBeenCalled();
  });
});
