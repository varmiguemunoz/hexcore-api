import { Queue } from 'bullmq';
import { createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';

export class SmsProducer {
  constructor() {
    this._queue = new Queue(QUEUE_NAMES.SMS, {
      connection: createQueueConnection(),
      prefix: BULLMQ_PREFIX,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { age: 72 * 3600, count: 200 }
      }
    });
  }

  async add(payload) {
    return this._queue.add('send', payload);
  }

  getQueue() {
    return this._queue;
  }

  async close() {
    await this._queue.close();
  }
}
