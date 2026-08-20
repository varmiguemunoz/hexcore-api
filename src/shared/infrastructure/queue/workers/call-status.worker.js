import { Worker, QueueEvents } from 'bullmq';
import { createWorkerConnection, createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';
import { ENV } from '../../config/env.js';
import { logger } from '../../logging/logger.js';

const workerLogger = logger.child({ module: 'call-status-worker' });

export function startCallStatusWorker({ handleCallStatusCmd }) {
  if (!handleCallStatusCmd) {
    throw new Error('startCallStatusWorker: handleCallStatusCmd is required');
  }

  const workerConnection = createWorkerConnection();
  const eventsConnection = createQueueConnection();

  const worker = new Worker(
    QUEUE_NAMES.CALL_STATUS,
    async (job) => {
      await handleCallStatusCmd.execute(job.data);
    },
    {
      connection: workerConnection,
      prefix: BULLMQ_PREFIX,
      concurrency: ENV.BULLMQ_CONCURRENCY_CALL_STATUS
    }
  );

  const queueEvents = new QueueEvents(QUEUE_NAMES.CALL_STATUS, {
    connection: eventsConnection,
    prefix: BULLMQ_PREFIX
  });

  worker.on('completed', (job) => {
    workerLogger.info('Call status job completed', {
      operation: 'queue.call-status',
      event: 'completed',
      jobId: job.id,
      attempt: job.attemptsMade
    });
  });

  worker.on('failed', (job, err) => {
    workerLogger.error('Call status job failed', {
      operation: 'queue.call-status',
      event: 'failed',
      jobId: job?.id,
      attempt: job?.attemptsMade,
      callSid: job?.data?.callSid,
      error: err.message
    });
  });

  worker.on('stalled', (jobId) => {
    workerLogger.warn('Call status job stalled', {
      operation: 'queue.call-status',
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
