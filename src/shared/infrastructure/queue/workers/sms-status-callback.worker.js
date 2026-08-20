import { Worker, QueueEvents } from 'bullmq';
import { createWorkerConnection, createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';
import { ENV } from '../../config/env.js';
import { logger } from '../../logging/logger.js';

const workerLogger = logger.child({ module: 'sms-status-callback-worker' });

export function startSmsStatusCallbackWorker({ handleSmsStatusCallbackCmd }) {
  if (!handleSmsStatusCallbackCmd) {
    throw new Error('startSmsStatusCallbackWorker: handleSmsStatusCallbackCmd is required');
  }

  const workerConnection = createWorkerConnection();
  const eventsConnection = createQueueConnection();

  const worker = new Worker(
    QUEUE_NAMES.SMS_STATUS_CALLBACK,
    async (job) => {
      await handleSmsStatusCallbackCmd.execute(job.data);
    },
    {
      connection: workerConnection,
      prefix: BULLMQ_PREFIX,
      concurrency: ENV.BULLMQ_CONCURRENCY_SMS_STATUS_CALLBACK
    }
  );

  const queueEvents = new QueueEvents(QUEUE_NAMES.SMS_STATUS_CALLBACK, {
    connection: eventsConnection,
    prefix: BULLMQ_PREFIX
  });

  worker.on('completed', (job) => {
    workerLogger.info('SMS status callback job completed', {
      operation: 'queue.sms-status-callback',
      event: 'completed',
      jobId: job.id,
      attempt: job.attemptsMade
    });
  });

  worker.on('failed', (job, err) => {
    workerLogger.error('SMS status callback job failed', {
      operation: 'queue.sms-status-callback',
      event: 'failed',
      jobId: job?.id,
      attempt: job?.attemptsMade,
      twilioMessageSid: job?.data?.twilioMessageSid,
      error: err.message
    });
  });

  worker.on('stalled', (jobId) => {
    workerLogger.warn('SMS status callback job stalled', {
      operation: 'queue.sms-status-callback',
      event: 'stalled',
      jobId
    });
  });

  return {
    worker,
    async close() {
      await worker.close();
      await queueEvents.close();
      await workerConnection.quit();
      await eventsConnection.quit();
    }
  };
}
