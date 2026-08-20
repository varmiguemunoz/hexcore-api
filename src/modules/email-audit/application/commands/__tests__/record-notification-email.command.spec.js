import { describe, it, expect, vi } from 'vitest';
import { RecordNotificationEmailCommand } from '../record-notification-email.command.js';
import { InvalidEmailAuditStatusError } from '../../../domain/email-audit.errors.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

function makeEmailAuditRepo(overrides = {}) {
  return {
    create: vi.fn().mockResolvedValue({ id: 1 }),
    ...overrides
  };
}

describe('RecordNotificationEmailCommand', () => {
  it('rejects an invalid create status before touching the repo', async () => {
    const emailAuditRepo = makeEmailAuditRepo();
    const cmd = new RecordNotificationEmailCommand({ emailAuditRepo, unitOfWork: fakeUnitOfWork });

    await expect(
      cmd.execute({
        organizationId: 10,
        sourceType: 'appointment',
        recipients: ['lead@example.com'],
        fromAddress: 'notifications@notifications.qliniq.ai',
        status: 'bogus'
      })
    ).rejects.toBeInstanceOf(InvalidEmailAuditStatusError);

    expect(emailAuditRepo.create).not.toHaveBeenCalled();
  });

  it('records a notification-class email within the unit of work', async () => {
    const emailAuditRepo = makeEmailAuditRepo();
    const cmd = new RecordNotificationEmailCommand({ emailAuditRepo, unitOfWork: fakeUnitOfWork });

    await cmd.execute({
      organizationId: 10,
      triggeredByUserId: 20,
      sourceType: 'appointment',
      sourceId: 40,
      recipients: ['lead@example.com'],
      fromAddress: 'notifications@notifications.qliniq.ai',
      replyTo: 'support@example.com',
      subject: 'Appointment Scheduled',
      sourceTrackingId: 'track-123',
      status: 'sent'
    });

    expect(emailAuditRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        organizationId: 10,
        triggeredByUserId: 20,
        emailClass: 'notification',
        sourceType: 'appointment',
        sourceId: 40,
        recipients: ['lead@example.com'],
        fromAddress: 'notifications@notifications.qliniq.ai',
        replyTo: 'support@example.com',
        subject: 'Appointment Scheduled',
        sourceTrackingId: 'track-123',
        status: 'sent'
      }),
      { transaction: fakeTx }
    );
  });

  it('defaults optional fields when omitted', async () => {
    const emailAuditRepo = makeEmailAuditRepo();
    const cmd = new RecordNotificationEmailCommand({ emailAuditRepo, unitOfWork: fakeUnitOfWork });

    await cmd.execute({
      organizationId: 10,
      sourceType: 'appointment',
      recipients: ['owner@example.com'],
      fromAddress: 'notifications@notifications.qliniq.ai',
      status: 'failed',
      failureReason: 'timeout'
    });

    expect(emailAuditRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        triggeredByUserId: null,
        sourceId: null,
        replyTo: null,
        subject: null,
        sourceTrackingId: null,
        status: 'failed',
        failureReason: 'timeout'
      }),
      { transaction: fakeTx }
    );
  });
});
