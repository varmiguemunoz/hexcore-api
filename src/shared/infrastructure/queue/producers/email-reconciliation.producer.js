import { Queue } from 'bullmq';
import { createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';

const POLL_INTERVAL_MS = 5 * 60 * 1000;

export class EmailReconciliationProducer {
  constructor() {
    this._queue = new Queue(QUEUE_NAMES.EMAIL_RECONCILIATION, {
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
      'email-reconciliation-repeat',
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
