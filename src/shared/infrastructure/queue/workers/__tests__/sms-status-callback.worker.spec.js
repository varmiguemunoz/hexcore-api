import { describe, it, expect, vi, beforeEach } from 'vitest';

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

vi.mock('../../../config/env.js', () => ({
  ENV: { BULLMQ_CONCURRENCY_SMS_STATUS_CALLBACK: 5 }
}));

vi.mock('../../../logging/logger.js', () => {
  const child = () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() });
  return { logger: { child } };
});

const { startSmsStatusCallbackWorker } = await import('../sms-status-callback.worker.js');

describe('SmsStatusCallbackWorker', () => {
  let handleSmsStatusCallbackCmd;

  beforeEach(() => {
    handleSmsStatusCallbackCmd = { execute: vi.fn().mockResolvedValue(undefined) };
  });

  it('throws when handleSmsStatusCallbackCmd is missing', () => {
    expect(() => startSmsStatusCallbackWorker({})).toThrow(/handleSmsStatusCallbackCmd is required/);
  });

  it('invokes the command with the job payload as-is', async () => {
    const handle = startSmsStatusCallbackWorker({ handleSmsStatusCallbackCmd });
    const payload = {
      organizationId: 1,
      twilioMessageSid: 'SMabc',
      messageStatus: 'delivered',
      errorCode: null,
      errorMessage: null
    };
    await handle.worker.processor({ data: payload });
    expect(handleSmsStatusCallbackCmd.execute).toHaveBeenCalledWith(payload);
  });

  it('propagates command errors so BullMQ retries', async () => {
    handleSmsStatusCallbackCmd.execute.mockRejectedValue(new Error('db unavailable'));
    const handle = startSmsStatusCallbackWorker({ handleSmsStatusCallbackCmd });
    await expect(handle.worker.processor({ data: { organizationId: 1 } })).rejects.toThrow('db unavailable');
  });
});
