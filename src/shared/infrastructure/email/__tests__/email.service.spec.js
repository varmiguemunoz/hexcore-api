import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../paubox/paubox.client.js', () => ({
  sendNotificationEmail: vi.fn().mockResolvedValue({ sourceTrackingId: 'track-1' })
}));

vi.mock('../templates/index.js', () => ({
  emailTemplates: {
    'case.created': vi.fn(() => ({ subject: 'Lead: case.created', html: '<p>lead-case</p>' })),
    'appointment.created': vi.fn((payload) => ({
      subject: `Lead: appointment.created ${payload.title ?? ''}`,
      html: '<p>lead-appointment</p>'
    }))
  },
  emailOwnerTemplates: {
    'appointment.created': vi.fn((payload) => ({
      subject: `Owner: appointment.created ${payload.title ?? ''}`,
      html: '<p>owner-appointment</p>'
    }))
  }
}));

import { emailService } from '../email.service.js';
import { sendNotificationEmail } from '../paubox/paubox.client.js';

function makeSenderIdentityQuery(identity = { companyName: 'Acme', supportEmail: 'support@acme.com' }) {
  return { execute: vi.fn().mockResolvedValue(identity) };
}

function makeRecordCmd() {
  return { execute: vi.fn().mockResolvedValue({ id: 1 }) };
}

function makeOwnerQuery(ownerEmail = 'owner@example.com') {
  return { execute: vi.fn().mockResolvedValue(ownerEmail) };
}

describe('EmailService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends only to the lead recipient for non-appointment events (no owner fan-out)', async () => {
    const recordNotificationEmailCmd = makeRecordCmd();
    const getOrgOwnerEmailQuery = makeOwnerQuery();

    emailService.configure({
      getOrganizationSenderIdentityQuery: makeSenderIdentityQuery(),
      recordNotificationEmailCmd,
      getOrgOwnerEmailQuery
    });

    await emailService.send({
      to: 'lead@example.com',
      eventName: 'case.created',
      payload: { organizationId: 10, caseId: 5, createdBy: 20 }
    });

    expect(sendNotificationEmail).toHaveBeenCalledTimes(1);
    expect(sendNotificationEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'miguel@scyllatech.com', subject: 'Lead: case.created' })
    );
    expect(getOrgOwnerEmailQuery.execute).not.toHaveBeenCalled();
    expect(recordNotificationEmailCmd.execute).toHaveBeenCalledTimes(1);
    expect(recordNotificationEmailCmd.execute).toHaveBeenCalledWith(
      expect.objectContaining({ organizationId: 10, sourceType: 'case', sourceId: 5, status: 'sent' })
    );
  });

  it('fans out to the org owner for appointment.* events using the owner-facing template', async () => {
    const recordNotificationEmailCmd = makeRecordCmd();
    const getOrgOwnerEmailQuery = makeOwnerQuery('owner@example.com');

    emailService.configure({
      getOrganizationSenderIdentityQuery: makeSenderIdentityQuery(),
      recordNotificationEmailCmd,
      getOrgOwnerEmailQuery
    });

    await emailService.send({
      to: 'miguel@scyllatech.com',
      eventName: 'appointment.created',
      payload: { organizationId: 10, appointmentId: 40, createdBy: 20, title: 'Visit' }
    });

    expect(sendNotificationEmail).toHaveBeenCalledTimes(2);
    expect(sendNotificationEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'miguel@scyllatech.com', subject: 'Lead: appointment.created Visit' })
    );
    expect(sendNotificationEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'miguel@scyllatech.com', subject: 'Owner: appointment.created Visit' })
    );
    expect(recordNotificationEmailCmd.execute).toHaveBeenCalledTimes(2);
  });

  it('skips the owner copy when the owner email matches the lead recipient', async () => {
    const recordNotificationEmailCmd = makeRecordCmd();
    const getOrgOwnerEmailQuery = makeOwnerQuery('miguel@scyllatech.com');

    emailService.configure({
      getOrganizationSenderIdentityQuery: makeSenderIdentityQuery(),
      recordNotificationEmailCmd,
      getOrgOwnerEmailQuery
    });

    await emailService.send({
      to: 'lead@example.com',
      eventName: 'appointment.created',
      payload: { organizationId: 10, appointmentId: 40, title: 'Visit' }
    });

    expect(sendNotificationEmail).toHaveBeenCalledTimes(1);
  });

  it('still notifies the owner when there is no lead recipient', async () => {
    const recordNotificationEmailCmd = makeRecordCmd();
    const getOrgOwnerEmailQuery = makeOwnerQuery('owner@example.com');

    emailService.configure({
      getOrganizationSenderIdentityQuery: makeSenderIdentityQuery(),
      recordNotificationEmailCmd,
      getOrgOwnerEmailQuery
    });

    await emailService.send({
      to: null,
      eventName: 'appointment.created',
      payload: { organizationId: 10, appointmentId: 40, title: 'Visit' }
    });

    expect(sendNotificationEmail).toHaveBeenCalledTimes(1);
    expect(sendNotificationEmail).toHaveBeenCalledWith(expect.objectContaining({ to: 'owner@example.com' }));
  });

  it('records a failed status when the Paubox send rejects', async () => {
    const recordNotificationEmailCmd = makeRecordCmd();
    sendNotificationEmail.mockRejectedValueOnce(new Error('paubox down'));

    emailService.configure({
      getOrganizationSenderIdentityQuery: makeSenderIdentityQuery(),
      recordNotificationEmailCmd,
      getOrgOwnerEmailQuery: makeOwnerQuery(null)
    });

    await emailService.send({
      to: 'lead@example.com',
      eventName: 'case.created',
      payload: { organizationId: 10, caseId: 5 }
    });

    expect(recordNotificationEmailCmd.execute).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'failed', failureReason: 'paubox down' })
    );
  });

  it('does nothing when no organizationId is present on the payload', async () => {
    emailService.configure({
      getOrganizationSenderIdentityQuery: makeSenderIdentityQuery(),
      recordNotificationEmailCmd: makeRecordCmd(),
      getOrgOwnerEmailQuery: makeOwnerQuery()
    });

    await emailService.send({ to: 'lead@example.com', eventName: 'case.created', payload: {} });

    expect(sendNotificationEmail).not.toHaveBeenCalled();
  });

  it('sets the sender local-part to noreply@ on the notifications domain', async () => {
    emailService.configure({
      getOrganizationSenderIdentityQuery: makeSenderIdentityQuery(),
      recordNotificationEmailCmd: makeRecordCmd(),
      getOrgOwnerEmailQuery: makeOwnerQuery()
    });

    await emailService.send({
      to: 'lead@example.com',
      eventName: 'case.created',
      payload: { organizationId: 10, caseId: 5, createdBy: 20 }
    });

    expect(sendNotificationEmail).toHaveBeenCalledWith(
      expect.objectContaining({ from: expect.stringMatching(/<noreply@notifications\./) })
    );
  });
});
