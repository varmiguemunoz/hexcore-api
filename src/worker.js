import 'dotenv/config';
import { prisma } from './shared/infrastructure/database/prisma/prisma.client.js';
import { logger, safeError } from './shared/infrastructure/logging/logger.js';
import { eventBus } from './shared/domain/domain-events.js';
import { UnitOfWork } from './shared/infrastructure/database/unit-of-work.js';
import { FileRepository } from './modules/common/infrastructure/file.repository.js';
import { CommunicationsRepository } from './modules/communications/infrastructure/communications.repository.js';
import { HandleInboundSmsCommand } from './modules/communications/application/commands/handle-inbound-sms.command.js';
import { HandleSmsStatusCallbackCommand } from './modules/communications/application/commands/handle-sms-status-callback.command.js';
import { HandleCallStatusCommand } from './modules/communications/application/commands/handle-call-status.command.js';
import { MmsFetchProducer } from './shared/infrastructure/queue/producers/mms-fetch.producer.js';
import { startEmailWorker } from './shared/infrastructure/queue/workers/email.worker.js';
import { startS3UploadWorker } from './shared/infrastructure/queue/workers/s3-upload.worker.js';
import { startSmsWorker } from './shared/infrastructure/queue/workers/sms.worker.js';
import { startSmsInboundWorker } from './shared/infrastructure/queue/workers/sms-inbound.worker.js';
import { startSmsStatusCallbackWorker } from './shared/infrastructure/queue/workers/sms-status-callback.worker.js';
import { startCallStatusWorker } from './shared/infrastructure/queue/workers/call-status.worker.js';
import { startMmsFetchWorker } from './shared/infrastructure/queue/workers/mms-fetch.worker.js';
import { startA2pBrandPollWorker } from './shared/infrastructure/queue/workers/a2p-brand-poll.worker.js';
import { A2pBrandPollProducer } from './shared/infrastructure/queue/producers/a2p-brand-poll.producer.js';
import { startEmailReconciliationWorker } from './shared/infrastructure/queue/workers/email-reconciliation.worker.js';
import { EmailReconciliationProducer } from './shared/infrastructure/queue/producers/email-reconciliation.producer.js';

const workerLogger = logger.child({ module: 'worker' });

async function start() {
  await prisma.$connect();

  const fileRepo = new FileRepository({ prisma });
  const commRepo = new CommunicationsRepository({ prisma });
  const unitOfWork = new UnitOfWork({ prisma });
  const mmsFetchProducer = new MmsFetchProducer();

  const handleInboundSmsCmd = new HandleInboundSmsCommand({
    unitOfWork,
    commRepo,
    eventBus,
    fileRepo,
    mmsFetchProducer
  });
  const handleSmsStatusCallbackCmd = new HandleSmsStatusCallbackCommand({ commRepo, eventBus });
  const handleCallStatusCmd = new HandleCallStatusCommand({ commRepo, eventBus });

  const emailHandle = startEmailWorker();
  const s3Handle = startS3UploadWorker({ fileRepo });
  const smsHandle = startSmsWorker();
  const smsInboundHandle = startSmsInboundWorker({ handleInboundSmsCmd });
  const smsStatusCallbackHandle = startSmsStatusCallbackWorker({ handleSmsStatusCallbackCmd });
  const callStatusHandle = startCallStatusWorker({ handleCallStatusCmd });
  const mmsFetchHandle = startMmsFetchWorker({ fileRepo });
  const a2pBrandPollHandle = startA2pBrandPollWorker({ prisma });
  const emailReconciliationHandle = startEmailReconciliationWorker({ prisma });

  const a2pBrandPollProducer = new A2pBrandPollProducer();
  await a2pBrandPollProducer.scheduleRepeat();

  const emailReconciliationProducer = new EmailReconciliationProducer();
  await emailReconciliationProducer.scheduleRepeat();

  workerLogger.info('Worker process started', {
    operation: 'worker.startup',
    queues: [
      'email',
      's3-upload',
      'sms',
      'sms-inbound',
      'sms-status-callback',
      'call-status',
      'mms-fetch',
      'a2p-brand-poll',
      'email-reconciliation'
    ]
  });

  const shutdown = async (signal) => {
    workerLogger.info('Worker shutdown signal received', { operation: 'worker.shutdown', signal });
    try {
      await emailHandle.close();
      await s3Handle.close();
      await smsHandle.close();
      await smsInboundHandle.close();
      await smsStatusCallbackHandle.close();
      await callStatusHandle.close();
      await mmsFetchHandle.close();
      await mmsFetchProducer.close();
      await a2pBrandPollHandle.close();
      await a2pBrandPollProducer.close();
      await emailReconciliationHandle.close();
      await emailReconciliationProducer.close();
      await prisma.$disconnect();
      workerLogger.info('Worker graceful shutdown complete', { operation: 'worker.shutdown', signal });
    } catch (err) {
      workerLogger.error('Error during worker shutdown', { operation: 'worker.error', error: safeError(err) });
    }
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('uncaughtException', (err) => {
    workerLogger.fatal('Uncaught exception in worker', {
      operation: 'worker.fatal',
      event: 'uncaughtException',
      error: safeError(err)
    });
    setTimeout(() => process.exit(1), 1000);
  });

  process.on('unhandledRejection', (reason) => {
    const error = reason instanceof Error ? reason : new Error(String(reason));
    workerLogger.fatal('Unhandled rejection in worker', {
      operation: 'worker.fatal',
      event: 'unhandledRejection',
      error: safeError(error)
    });
  });
}

start().catch((err) => {
  logger.fatal('Worker process failed to start', {
    operation: 'worker.fatal',
    event: 'startup_failed',
    error: safeError(err)
  });
  process.exit(1);
});
