import { Worker, QueueEvents, Queue } from 'bullmq';
import { createWorkerConnection, createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';
import { ENV } from '../../config/env.js';
import { logger } from '../../logging/logger.js';
import { EmailAuditRepository } from '../../../../modules/email-audit/infrastructure/email-audit.repository.js';
import { createEmailAuditModule } from '../../../../modules/email-audit/email-audit.module.js';
import { reconcileEmailAudit } from '../../../../modules/email-audit/application/services/paubox-reconciliation.service.js';
import { InvalidEmailAuditStatusTransitionError } from '../../../../modules/email-audit/domain/email-audit.errors.js';

const workerLogger = logger.child({ module: 'email-reconciliation-worker' });

const RECONCILE_JOB_NAME = 'reconcile-one';
const RECONCILE_TIMEOUT_MS = 20 * 1000;
const PENDING_STATUSES = ['sent', 'temporary_failure'];
const RECONCILE_JOB_OPTIONS = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 5000 },
  removeOnComplete: { count: 100 },
  removeOnFail: { age: 72 * 3600, count: 200 }
};

function withTimeout(promise, ms, message) {
  return Promise.race([promise, new Promise((_resolve, reject) => setTimeout(() => reject(new Error(message)), ms))]);
}

async function runTick({ emailAuditRepo, fanOutQueue }) {
  const pending = await emailAuditRepo.findAuditsNeedingReconciliation();
  if (pending.length === 0) return;

  await fanOutQueue.addBulk(
    pending.map((audit) => ({
      name: RECONCILE_JOB_NAME,
      data: { sourceTrackingId: audit.sourceTrackingId },
      opts: RECONCILE_JOB_OPTIONS
    }))
  );
}

async function runReconcileOne({
  emailAuditRepo,
  updateEmailDeliveryStatusCmd,
  recordEmailOpenedCmd,
  sourceTrackingId
}) {
  const audit = await emailAuditRepo.findByTrackingId(sourceTrackingId);
  if (!audit || !PENDING_STATUSES.includes(audit.status)) return;

  try {
    await withTimeout(
      reconcileEmailAudit({ audit, updateEmailDeliveryStatusCmd, recordEmailOpenedCmd }),
      RECONCILE_TIMEOUT_MS,
      `Email reconciliation timed out for tracking id ${sourceTrackingId}`
    );
  } catch (err) {
    if (err instanceof InvalidEmailAuditStatusTransitionError) {
      workerLogger.warn('Skipping invalid status transition during reconciliation', {
        operation: 'email-reconciliation',
        sourceTrackingId,
        error: err.message
      });
      return;
    }
    throw err;
  }
}

export function startEmailReconciliationWorker({ prisma }) {
  const emailAuditRepo = new EmailAuditRepository({ prisma });
  const { updateEmailDeliveryStatusCmd, recordEmailOpenedCmd } = createEmailAuditModule({ prisma });

  const workerConnection = createWorkerConnection();
  const eventsConnection = createQueueConnection();
  const fanOutQueue = new Queue(QUEUE_NAMES.EMAIL_RECONCILIATION, {
    connection: createQueueConnection(),
    prefix: BULLMQ_PREFIX
  });

  const worker = new Worker(
    QUEUE_NAMES.EMAIL_RECONCILIATION,
    async (job) => {
      if (job.name === RECONCILE_JOB_NAME) {
        await runReconcileOne({
          emailAuditRepo,
          updateEmailDeliveryStatusCmd,
          recordEmailOpenedCmd,
          sourceTrackingId: job.data.sourceTrackingId
        });
        return;
      }

      await runTick({ emailAuditRepo, fanOutQueue });
    },
    {
      connection: workerConnection,
      prefix: BULLMQ_PREFIX,
      concurrency: ENV.BULLMQ_CONCURRENCY_EMAIL_RECONCILIATION
    }
  );

  const queueEvents = new QueueEvents(QUEUE_NAMES.EMAIL_RECONCILIATION, {
    connection: eventsConnection,
    prefix: BULLMQ_PREFIX
  });

  worker.on('completed', (job) => {
    workerLogger.info('Email reconciliation job completed', {
      operation: 'queue.email-reconciliation',
      event: 'completed',
      jobId: job.id,
      jobName: job.name
    });
  });

  worker.on('failed', (job, err) => {
    workerLogger.error('Email reconciliation job failed', {
      operation: 'queue.email-reconciliation',
      event: 'failed',
      jobId: job?.id,
      jobName: job?.name,
      error: err.message
    });
  });

  worker.on('stalled', (jobId) => {
    workerLogger.warn('Email reconciliation job stalled', {
      operation: 'queue.email-reconciliation',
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
