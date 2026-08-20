import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('bullmq', () => ({
  Worker: class {
    constructor(_name, processor) {
      this.on = vi.fn();
      this.close = vi.fn();
      this.processor = processor;
    }
  },
  QueueEvents: class {
    constructor() {
      this.close = vi.fn();
    }
  }
}));

vi.mock('../../bullmq.client.js', () => ({
  createWorkerConnection: () => ({ quit: vi.fn() }),
  createQueueConnection: () => ({ quit: vi.fn() }),
  BULLMQ_PREFIX: 'test'
}));

const uploadDone = vi.fn().mockResolvedValue(undefined);
vi.mock('@aws-sdk/lib-storage', () => ({
  Upload: class {
    constructor() {
      this.done = uploadDone;
    }
  }
}));

vi.mock('../../../aws/s3.client.js', () => ({ s3Client: {} }));

vi.mock('../../../config/env.js', () => ({
  ENV: {
    TWILIO_ACCOUNT_SID: 'AC-test',
    TWILIO_AUTH_TOKEN: 'token-test',
    AWS_BUCKET_NAME: 'test-bucket',
    BULLMQ_CONCURRENCY_MMS_FETCH: 3
  }
}));

vi.mock('../../../logging/logger.js', () => {
  const child = () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() });
  return { logger: { child } };
});

const { startMmsFetchWorker } = await import('../mms-fetch.worker.js');

describe('MmsFetchWorker — job processor', () => {
  let fileRepo;
  let processor;

  const baseJob = {
    data: {
      organizationId: 1,
      messageId: 300,
      twilioMessageSid: 'SMabc123',
      mediaIndex: 0,
      mediaUrl: 'https://api.twilio.com/media/abc',
      contentType: 'image/jpeg'
    }
  };

  beforeEach(() => {
    uploadDone.mockClear();
    fileRepo = {
      findFileByCommMessageMedia: vi.fn().mockResolvedValue(null),
      createFileRecord: vi.fn().mockResolvedValue({ id: 42 })
    };
    global.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'image/jpeg' },
      arrayBuffer: async () => new ArrayBuffer(128)
    }));

    const handle = startMmsFetchWorker({ fileRepo });
    processor = handle.worker.processor;
  });

  afterEach(() => {
    delete global.fetch;
  });

  it('throws when fileRepo is missing', () => {
    expect(() => startMmsFetchWorker({})).toThrow(/fileRepo is required/);
  });

  it('skips work when File already exists (idempotency)', async () => {
    fileRepo.findFileByCommMessageMedia.mockResolvedValue({ id: 999 });
    const result = await processor(baseJob);
    expect(result).toEqual({ fileId: '999', skipped: true });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(fileRepo.createFileRecord).not.toHaveBeenCalled();
  });

  it('fetches from Twilio with basic-auth, uploads to S3, creates File record', async () => {
    const result = await processor(baseJob);

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.twilio.com/media/abc',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Basic ' + Buffer.from('AC-test:token-test').toString('base64')
        }),
        redirect: 'follow'
      })
    );
    expect(uploadDone).toHaveBeenCalledOnce();
    expect(fileRepo.createFileRecord).toHaveBeenCalledOnce();
    const createArgs = fileRepo.createFileRecord.mock.calls[0][0];
    expect(createArgs).toMatchObject({
      organizationId: 1,
      entityType: 'comm_message',
      entityId: 300,
      fileType: 'image/jpeg',
      fileExtension: 'jpg',
      category: 'photos',
      uploadedBy: null,
      uploadSource: 'mms_inbound'
    });
    expect(createArgs.metadata).toMatchObject({
      twilioMessageSid: 'SMabc123',
      mediaIndex: 0,
      twilioMediaUrl: 'https://api.twilio.com/media/abc'
    });
    expect(createArgs.s3Key).toMatch(/^orgs\/1\/inbound-mms\/\d{4}-\d{2}\/SMabc123-0\.jpg$/);
    expect(result).toEqual({ fileId: '42', skipped: false });
  });

  it('throws on non-2xx from Twilio (triggers BullMQ retry)', async () => {
    global.fetch = vi.fn(async () => ({ ok: false, status: 404 }));
    await expect(processor(baseJob)).rejects.toThrow(/Twilio media fetch failed with status 404/);
    expect(fileRepo.createFileRecord).not.toHaveBeenCalled();
  });

  it('picks category "other" for unknown mime', async () => {
    const job = { data: { ...baseJob.data, contentType: 'application/octet-stream' } };
    await processor(job);
    const args = fileRepo.createFileRecord.mock.calls[0][0];
    expect(args.category).toBe('other');
    expect(args.fileExtension).toBe('bin');
  });

  it('falls back to fetched Content-Type when hint is missing', async () => {
    global.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'image/png' },
      arrayBuffer: async () => new ArrayBuffer(16)
    }));
    const job = { data: { ...baseJob.data, contentType: null } };
    await processor(job);
    const args = fileRepo.createFileRecord.mock.calls[0][0];
    expect(args.fileType).toBe('image/png');
    expect(args.fileExtension).toBe('png');
  });
});
