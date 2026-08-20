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
  ENV: { BULLMQ_CONCURRENCY_CALL_STATUS: 5 }
}));

vi.mock('../../../logging/logger.js', () => {
  const child = () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() });
  return { logger: { child } };
});

const { startCallStatusWorker } = await import('../call-status.worker.js');

describe('CallStatusWorker', () => {
  let handleCallStatusCmd;

  beforeEach(() => {
    handleCallStatusCmd = { execute: vi.fn().mockResolvedValue(undefined) };
  });

  it('throws when handleCallStatusCmd is missing', () => {
    expect(() => startCallStatusWorker({})).toThrow(/handleCallStatusCmd is required/);
  });

  it('invokes the command with the job payload as-is', async () => {
    const handle = startCallStatusWorker({ handleCallStatusCmd });
    const payload = {
      organizationId: 1,
      callSid: 'CAabc',
      callStatus: 'completed',
      errorCode: null,
      errorMessage: null
    };
    await handle.worker.processor({ data: payload });
    expect(handleCallStatusCmd.execute).toHaveBeenCalledWith(payload);
  });

  it('propagates command errors so BullMQ retries', async () => {
    handleCallStatusCmd.execute.mockRejectedValue(new Error('twilio API down'));
    const handle = startCallStatusWorker({ handleCallStatusCmd });
    await expect(handle.worker.processor({ data: { organizationId: 1 } })).rejects.toThrow('twilio API down');
  });
});
