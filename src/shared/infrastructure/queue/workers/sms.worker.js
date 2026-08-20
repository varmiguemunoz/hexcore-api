import { Worker, QueueEvents } from 'bullmq';
import { createWorkerConnection, createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';
import { sendSms } from '../../sms/twilio.client.js';
import { ENV } from '../../config/env.js';
import { logger } from '../../logging/logger.js';

const workerLogger = logger.child({ module: 'sms-worker' });

export function startSmsWorker() {
  const workerConnection = createWorkerConnection();
  const eventsConnection = createQueueConnection();

  const worker = new Worker(
    QUEUE_NAMES.SMS,
    async (job) => {
      const { to, body, messagingServiceSid } = job.data;
      await sendSms({ to, body, messagingServiceSid });
    },
    {
      connection: workerConnection,
      prefix: BULLMQ_PREFIX,
      concurrency: ENV.BULLMQ_CONCURRENCY_SMS
    }
  );

  const queueEvents = new QueueEvents(QUEUE_NAMES.SMS, { connection: eventsConnection, prefix: BULLMQ_PREFIX });

  worker.on('completed', (job) => {
    workerLogger.info('SMS job completed', {
      operation: 'queue.sms',
      event: 'completed',
      jobId: job.id,
      attempt: job.attemptsMade
    });
  });

  worker.on('failed', (job, err) => {
    workerLogger.error('SMS job failed', {
      operation: 'queue.sms',
      event: 'failed',
      jobId: job?.id,
      attempt: job?.attemptsMade,
      error: err.message
    });
  });

  worker.on('stalled', (jobId) => {
    workerLogger.warn('SMS job stalled', {
      operation: 'queue.sms',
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
