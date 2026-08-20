import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HandleInboundSmsCommand } from '../handle-inbound-sms.command.js';

function makeCommand(overrides = {}) {
  const commRepo = {
    findMessageByTwilioSid: vi.fn(),
    findContactByPhone: vi.fn().mockResolvedValue(null),
    createContact: vi.fn(async (data) => ({ id: 100, ...data, dndSms: false })),
    getOrCreateConversation: vi.fn(async () => ({ id: 200, status: 'open', unreadCount: 0 })),
    updateConversation: vi.fn(async (id, patch) => ({ id, ...patch, unreadCount: 0, status: patch.status ?? 'open' })),
    createMessage: vi.fn(async (data) => ({ id: 300n, ...data })),
    updateContact: vi.fn()
  };
  const unitOfWork = {
    run: vi.fn(async (fn) => fn({}))
  };
  const eventBus = { publish: vi.fn() };
  const mmsFetchProducer = { add: vi.fn().mockResolvedValue({ id: 'job-1' }) };
  const fileRepo = { findFileByCommMessageMedia: vi.fn().mockResolvedValue(null) };

  const cmd = new HandleInboundSmsCommand({
    unitOfWork,
    commRepo,
    eventBus,
    fileRepo,
    mmsFetchProducer,
    ...overrides
  });

  return { cmd, commRepo, unitOfWork, eventBus, mmsFetchProducer, fileRepo };
}

const basePayload = {
  organizationId: 1,
  from: '+15551234567',
  to: '+18334393219',
  body: 'Hello',
  twilioMessageSid: 'SMabc123'
};

describe('HandleInboundSmsCommand — text-only message', () => {
  let ctx;
  beforeEach(() => {
    ctx = makeCommand();
  });

  it('inserts message and publishes event on first delivery', async () => {
    ctx.commRepo.findMessageByTwilioSid.mockResolvedValue(null);
    const msg = await ctx.cmd.execute(basePayload);
    expect(ctx.commRepo.createMessage).toHaveBeenCalledOnce();
    expect(ctx.eventBus.publish).toHaveBeenCalledOnce();
    expect(ctx.mmsFetchProducer.add).not.toHaveBeenCalled();
    expect(msg.id).toBe(300n);
  });

  it('returns existing message on dedup hit (no media)', async () => {
    const existing = { id: 555n, body: 'Hello' };
    ctx.commRepo.findMessageByTwilioSid.mockResolvedValue(existing);
    const result = await ctx.cmd.execute(basePayload);
    expect(result).toBe(existing);
    expect(ctx.commRepo.createMessage).not.toHaveBeenCalled();
    expect(ctx.mmsFetchProducer.add).not.toHaveBeenCalled();
  });

  it('rejects when body is empty and no media', async () => {
    await expect(ctx.cmd.execute({ ...basePayload, body: '' })).rejects.toThrow();
  });
});

describe('HandleInboundSmsCommand — MMS message', () => {
  let ctx;
  const mmsPayload = {
    ...basePayload,
    body: '',
    numMedia: '2',
    mediaUrls: ['https://api.twilio.com/media/1', 'https://api.twilio.com/media/2'],
    mediaContentTypes: ['image/jpeg', 'image/png']
  };

  beforeEach(() => {
    ctx = makeCommand();
    ctx.commRepo.findMessageByTwilioSid.mockResolvedValue(null);
  });

  it('accepts empty body when media is present', async () => {
    await ctx.cmd.execute(mmsPayload);
    expect(ctx.commRepo.createMessage).toHaveBeenCalledOnce();
    const createArgs = ctx.commRepo.createMessage.mock.calls[0][0];
    expect(createArgs.body).toBe('📎 2 attachments');
  });

  it('enqueues one mms-fetch job per media', async () => {
    await ctx.cmd.execute(mmsPayload);
    expect(ctx.mmsFetchProducer.add).toHaveBeenCalledTimes(2);
    expect(ctx.mmsFetchProducer.add.mock.calls[0][0]).toMatchObject({
      organizationId: 1,
      messageId: 300,
      twilioMessageSid: 'SMabc123',
      mediaIndex: 0,
      mediaUrl: 'https://api.twilio.com/media/1',
      contentType: 'image/jpeg'
    });
    expect(ctx.mmsFetchProducer.add.mock.calls[1][0].mediaIndex).toBe(1);
  });

  it('skips media that already has a File record (retry-safe)', async () => {
    ctx.fileRepo.findFileByCommMessageMedia.mockImplementation(async ({ mediaIndex }) =>
      mediaIndex === 0 ? { id: 999 } : null
    );
    await ctx.cmd.execute(mmsPayload);
    expect(ctx.mmsFetchProducer.add).toHaveBeenCalledOnce();
    expect(ctx.mmsFetchProducer.add.mock.calls[0][0].mediaIndex).toBe(1);
  });

  it('enqueues missing media on dedup-hit (BullMQ retry after partial completion)', async () => {
    const existing = { id: 555n, body: '' };
    ctx.commRepo.findMessageByTwilioSid.mockResolvedValue(existing);
    ctx.fileRepo.findFileByCommMessageMedia.mockImplementation(async ({ mediaIndex }) =>
      mediaIndex === 0 ? { id: 999 } : null
    );
    const result = await ctx.cmd.execute(mmsPayload);
    expect(result).toBe(existing);
    expect(ctx.commRepo.createMessage).not.toHaveBeenCalled();
    expect(ctx.mmsFetchProducer.add).toHaveBeenCalledOnce();
    expect(ctx.mmsFetchProducer.add.mock.calls[0][0].mediaIndex).toBe(1);
  });

  it('does not touch opt-in/opt-out logic when body is empty', async () => {
    await ctx.cmd.execute(mmsPayload);
    expect(ctx.commRepo.updateContact).not.toHaveBeenCalled();
  });

  it('is a no-op for media enqueue when mmsFetchProducer is not injected', async () => {
    ctx = makeCommand({ mmsFetchProducer: null });
    ctx.commRepo.findMessageByTwilioSid.mockResolvedValue(null);
    await ctx.cmd.execute(mmsPayload);
    expect(ctx.commRepo.createMessage).toHaveBeenCalledOnce();
  });

  it('handles P2002 race by returning existing message and enqueueing missing media', async () => {
    ctx.commRepo.findMessageByTwilioSid
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 555n, body: '' });
    const p2002 = Object.assign(new Error('unique'), {
      code: 'P2002',
      meta: { target: ['twilio_message_sid'] }
    });
    ctx.unitOfWork.run.mockRejectedValueOnce(p2002);
    const result = await ctx.cmd.execute(mmsPayload);
    expect(result.id).toBe(555n);
    expect(ctx.mmsFetchProducer.add).toHaveBeenCalledTimes(2);
  });
});
