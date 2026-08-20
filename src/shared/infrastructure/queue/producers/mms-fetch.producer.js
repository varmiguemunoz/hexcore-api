import { Queue } from 'bullmq';
import { createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';

export class MmsFetchProducer {
  constructor() {
    this._queue = new Queue(QUEUE_NAMES.MMS_FETCH, {
      connection: createQueueConnection(),
      prefix: BULLMQ_PREFIX,
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { age: 72 * 3600, count: 500 }
      }
    });
  }

  async add(payload) {
    return this._queue.add('fetch', payload);
  }

  getQueue() {
    return this._queue;
  }

  async close() {
    await this._queue.close();
  }
}
