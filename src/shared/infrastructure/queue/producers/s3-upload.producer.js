import { Queue } from 'bullmq';
import { createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';

export class S3UploadProducer {
  constructor() {
    this._queue = new Queue(QUEUE_NAMES.S3_UPLOAD, {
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
    return this._queue.add('upload', payload);
  }

  getQueue() {
    return this._queue;
  }

  async close() {
    await this._queue.close();
  }
}
