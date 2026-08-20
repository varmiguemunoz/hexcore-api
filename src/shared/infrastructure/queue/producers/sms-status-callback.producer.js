import { Queue } from 'bullmq';
import { createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';

export class SmsStatusCallbackProducer {
  constructor() {
    this._queue = new Queue(QUEUE_NAMES.SMS_STATUS_CALLBACK, {
      connection: createQueueConnection(),
      prefix: BULLMQ_PREFIX,
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { age: 72 * 3600, count: 500 }
      }
    });
  }

  async add(payload) {
    return this._queue.add('process', payload);
  }

  getQueue() {
    return this._queue;
  }

  async close() {
    await this._queue.close();
  }
}
