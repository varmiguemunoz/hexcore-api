import { Worker, QueueEvents } from 'bullmq';
import { createWorkerConnection, createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';
import { sendNotificationEmail } from '../../email/paubox/paubox.client.js';
import { logger } from '../../logging/logger.js';
import { ENV } from '../../config/env.js';

const workerLogger = logger.child({ module: 'email-worker' });

export function startEmailWorker() {
  const workerConnection = createWorkerConnection();
  const eventsConnection = createQueueConnection();

  const worker = new Worker(
    QUEUE_NAMES.EMAIL,
    async (job) => {
      const { to, subject, html } = job.data;
      await sendNotificationEmail({ from: `noreply@${ENV.PAUBOX_NOTIFICATIONS_DOMAIN}`, to, subject, html });
    },
    {
      connection: workerConnection,
      prefix: BULLMQ_PREFIX,
      concurrency: ENV.BULLMQ_CONCURRENCY_EMAIL
    }
  );

  const queueEvents = new QueueEvents(QUEUE_NAMES.EMAIL, { connection: eventsConnection, prefix: BULLMQ_PREFIX });

  worker.on('completed', (job) => {
    workerLogger.info('Email job completed', {
      operation: 'queue.email',
      event: 'completed',
      jobId: job.id,
      to: job.data.to,
      attempt: job.attemptsMade
    });
  });

  worker.on('failed', (job, err) => {
    workerLogger.error('Email job failed', {
      operation: 'queue.email',
      event: 'failed',
      jobId: job?.id,
      to: job?.data?.to,
      attempt: job?.attemptsMade,
      error: err.message
    });
  });

  worker.on('stalled', (jobId) => {
    workerLogger.warn('Email job stalled', {
      operation: 'queue.email',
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
