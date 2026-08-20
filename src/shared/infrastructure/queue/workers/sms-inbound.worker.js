import { Worker, QueueEvents } from 'bullmq';
import { createWorkerConnection, createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';
import { ENV } from '../../config/env.js';
import { logger } from '../../logging/logger.js';

const workerLogger = logger.child({ module: 'sms-inbound-worker' });

export function startSmsInboundWorker({ handleInboundSmsCmd }) {
  if (!handleInboundSmsCmd) {
    throw new Error('startSmsInboundWorker: handleInboundSmsCmd is required');
  }

  const workerConnection = createWorkerConnection();
  const eventsConnection = createQueueConnection();

  const worker = new Worker(
    QUEUE_NAMES.SMS_INBOUND,
    async (job) => {
      await handleInboundSmsCmd.execute(job.data);
    },
    {
      connection: workerConnection,
      prefix: BULLMQ_PREFIX,
      concurrency: ENV.BULLMQ_CONCURRENCY_SMS_INBOUND
    }
  );

  const queueEvents = new QueueEvents(QUEUE_NAMES.SMS_INBOUND, { connection: eventsConnection, prefix: BULLMQ_PREFIX });

  worker.on('completed', (job) => {
    workerLogger.info('SMS inbound job completed', {
      operation: 'queue.sms-inbound',
      event: 'completed',
      jobId: job.id,
      attempt: job.attemptsMade
    });
  });

  worker.on('failed', (job, err) => {
    workerLogger.error('SMS inbound job failed', {
      operation: 'queue.sms-inbound',
      event: 'failed',
      jobId: job?.id,
      attempt: job?.attemptsMade,
      twilioMessageSid: job?.data?.twilioMessageSid,
      error: err.message
    });
  });

  worker.on('stalled', (jobId) => {
    workerLogger.warn('SMS inbound job stalled', {
      operation: 'queue.sms-inbound',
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
