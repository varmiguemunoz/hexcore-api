import { Worker, QueueEvents } from 'bullmq';
import { createWorkerConnection, createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';
import { Upload } from '@aws-sdk/lib-storage';
import { s3Client } from '../../aws/s3.client.js';
import { ENV } from '../../config/env.js';
import { logger } from '../../logging/logger.js';
import fs from 'node:fs';
import { promises as fsp } from 'node:fs';

const workerLogger = logger.child({ module: 's3-upload-worker' });

function buildS3Key(originalFilename) {
  const safeName = (originalFilename || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
  return `uploads/${Date.now()}-${Math.round(Math.random() * 1e9)}-${safeName}`;
}

async function cleanupTemp(tempFilePath) {
  try {
    await fsp.unlink(tempFilePath);
  } catch {
    /* ignore */
  }
}

export function startS3UploadWorker({ fileRepo }) {
  const workerConnection = createWorkerConnection();
  const eventsConnection = createQueueConnection();

  const worker = new Worker(
    QUEUE_NAMES.S3_UPLOAD,
    async (job) => {
      const {
        tempFilePath,
        mimetype,
        originalFilename,
        organizationId,
        userId,
        entityType,
        entityId,
        category,
        fileDisplayName,
        fileName,
        fileExtension,
        fileSize
      } = job.data;

      try {
        const key = buildS3Key(originalFilename);
        const fileStream = fs.createReadStream(tempFilePath);

        const upload = new Upload({
          client: s3Client,
          params: {
            Bucket: ENV.AWS_BUCKET_NAME,
            Key: key,
            Body: fileStream,
            ContentType: mimetype || 'application/octet-stream'
          }
        });

        await upload.done();

        const s3Url = `https://${ENV.AWS_BUCKET_NAME}.s3.${ENV.AWS_REGION}.amazonaws.com/${key}`;

        const record = await fileRepo.createFileRecord({
          organizationId,
          entityType,
          entityId,
          fileName,
          fileDisplayName: fileDisplayName || fileName,
          s3Key: s3Url,
          fileSize,
          fileType: mimetype || 'application/octet-stream',
          fileExtension,
          category,
          uploadedBy: userId,
          uploadSource: 'api_upload'
        });

        return {
          id: record.id,
          url: record.s3Key,
          fileName: record.fileName,
          fileDisplayName: record.fileDisplayName,
          category: record.category
        };
      } finally {
        await cleanupTemp(tempFilePath);
      }
    },
    {
      connection: workerConnection,
      prefix: BULLMQ_PREFIX,
      concurrency: ENV.BULLMQ_CONCURRENCY_S3
    }
  );

  const queueEvents = new QueueEvents(QUEUE_NAMES.S3_UPLOAD, { connection: eventsConnection, prefix: BULLMQ_PREFIX });

  worker.on('completed', (job) => {
    workerLogger.info('S3 upload job completed', {
      operation: 'queue.s3-upload',
      event: 'completed',
      jobId: job.id,
      attempt: job.attemptsMade
    });
  });

  worker.on('failed', (job, err) => {
    workerLogger.error('S3 upload job failed', {
      operation: 'queue.s3-upload',
      event: 'failed',
      jobId: job?.id,
      attempt: job?.attemptsMade,
      error: err.message
    });
    if (job?.data?.tempFilePath) {
      cleanupTemp(job.data.tempFilePath);
    }
  });

  worker.on('stalled', (jobId) => {
    workerLogger.warn('S3 upload job stalled', {
      operation: 'queue.s3-upload',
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
