import { Queue } from 'bullmq';
import { createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';

const POLL_INTERVAL_MS = 15 * 60 * 1000;

export class A2pBrandPollProducer {
  constructor() {
    this._queue = new Queue(QUEUE_NAMES.A2P_BRAND_POLL, {
      connection: createQueueConnection(),
      prefix: BULLMQ_PREFIX,
      defaultJobOptions: {
        attempts: 1,
        removeOnComplete: { count: 20 },
        removeOnFail: { age: 72 * 3600, count: 50 }
      }
    });
  }

  async scheduleRepeat() {
    return this._queue.upsertJobScheduler(
      'a2p-brand-poll-repeat',
      { every: POLL_INTERVAL_MS },
      { name: 'poll', data: {} }
    );
  }

  getQueue() {
    return this._queue;
  }

  async close() {
    await this._queue.close();
  }
}
