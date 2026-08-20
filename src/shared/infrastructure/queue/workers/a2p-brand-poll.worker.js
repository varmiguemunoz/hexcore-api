import { Worker, QueueEvents, Queue } from 'bullmq';
import { createWorkerConnection, createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';
import { ENV } from '../../config/env.js';
import { logger } from '../../logging/logger.js';
import { CommunicationsRepository } from '../../../../modules/communications/infrastructure/communications.repository.js';
import { syncA2pBrandAndCampaign } from '../../../../modules/communications/application/services/a2p-status-sync.service.js';

const workerLogger = logger.child({ module: 'a2p-brand-poll-worker' });

const SYNC_JOB_NAME = 'sync-one';
const SYNC_TIMEOUT_MS = 20 * 1000;
const SYNC_JOB_OPTIONS = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 5000 },
  removeOnComplete: { count: 50 },
  removeOnFail: { age: 72 * 3600, count: 100 }
};

function withTimeout(promise, ms, message) {
  return Promise.race([promise, new Promise((_resolve, reject) => setTimeout(() => reject(new Error(message)), ms))]);
}

async function runTick({ commRepo, fanOutQueue }) {
  const pending = await commRepo.findA2pRegistrationsNeedingSync();
  if (pending.length === 0) return;

  await fanOutQueue.addBulk(
    pending.map((reg) => ({
      name: SYNC_JOB_NAME,
      data: { organizationId: reg.organizationId },
      opts: SYNC_JOB_OPTIONS
    }))
  );
}

async function runSyncOne({ commRepo, organizationId }) {
  const reg = await commRepo.getA2pRegistration({ organizationId });
  if (!reg) return;

  const { transientFailure } = await withTimeout(
    syncA2pBrandAndCampaign({ commRepo, organizationId, reg }),
    SYNC_TIMEOUT_MS,
    `A2P sync timed out for organization ${organizationId}`
  );

  if (transientFailure) {
    throw new Error(`Transient A2P sync failure for organization ${organizationId}`);
  }
}

export function startA2pBrandPollWorker({ prisma }) {
  const commRepo = new CommunicationsRepository({ prisma });
  const workerConnection = createWorkerConnection();
  const eventsConnection = createQueueConnection();
  const fanOutQueue = new Queue(QUEUE_NAMES.A2P_BRAND_POLL, {
    connection: createQueueConnection(),
    prefix: BULLMQ_PREFIX
  });

  const worker = new Worker(
    QUEUE_NAMES.A2P_BRAND_POLL,
    async (job) => {
      if (job.name === SYNC_JOB_NAME) {
        await runSyncOne({ commRepo, organizationId: job.data.organizationId });
        return;
      }

      await runTick({ commRepo, fanOutQueue });
    },
    {
      connection: workerConnection,
      prefix: BULLMQ_PREFIX,
      concurrency: ENV.BULLMQ_CONCURRENCY_A2P_BRAND_POLL
    }
  );

  const queueEvents = new QueueEvents(QUEUE_NAMES.A2P_BRAND_POLL, {
    connection: eventsConnection,
    prefix: BULLMQ_PREFIX
  });

  worker.on('completed', (job) => {
    workerLogger.info('A2P brand poll job completed', {
      operation: 'queue.a2p-brand-poll',
      event: 'completed',
      jobId: job.id,
      jobName: job.name
    });
  });

  worker.on('failed', (job, err) => {
    workerLogger.error('A2P brand poll job failed', {
      operation: 'queue.a2p-brand-poll',
      event: 'failed',
      jobId: job?.id,
      jobName: job?.name,
      error: err.message
    });
  });

  worker.on('stalled', (jobId) => {
    workerLogger.warn('A2P brand poll job stalled', {
      operation: 'queue.a2p-brand-poll',
      event: 'stalled',
      jobId
    });
  });

  return {
    worker,
    async close() {
      await worker.close();
      await queueEvents.close();
      await fanOutQueue.close();
      await workerConnection.quit();
      await eventsConnection.quit();
    }
  };
}
