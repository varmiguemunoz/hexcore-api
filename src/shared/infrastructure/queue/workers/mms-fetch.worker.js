import { Worker, QueueEvents } from 'bullmq';
import { Upload } from '@aws-sdk/lib-storage';
import { createWorkerConnection, createQueueConnection, BULLMQ_PREFIX } from '../bullmq.client.js';
import { QUEUE_NAMES } from '../queue.names.js';
import { s3Client } from '../../aws/s3.client.js';
import { ENV } from '../../config/env.js';
import { logger } from '../../logging/logger.js';

const workerLogger = logger.child({ module: 'mms-fetch-worker' });

const EXTENSION_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'application/pdf': 'pdf',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov'
};

const CATEGORY_BY_MIME_PREFIX = [
  ['image/', 'photos'],
  ['video/', 'photos'],
  ['application/pdf', 'medical_records']
];

function pickExtension(contentType) {
  if (!contentType) return 'bin';
  return EXTENSION_BY_MIME[contentType.toLowerCase()] ?? 'bin';
}

function pickCategory(contentType) {
  if (!contentType) return 'other';
  const lower = contentType.toLowerCase();
  const match = CATEGORY_BY_MIME_PREFIX.find(([prefix]) => lower.startsWith(prefix));
  return match ? match[1] : 'other';
}

function buildS3Key({ organizationId, twilioMessageSid, mediaIndex, extension }) {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `orgs/${organizationId}/inbound-mms/${yyyy}-${mm}/${twilioMessageSid}-${mediaIndex}.${extension}`;
}

async function fetchTwilioMedia({ mediaUrl, accountSid, authToken }) {
  const authHeader = 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64');
  const response = await fetch(mediaUrl, {
    headers: { Authorization: authHeader },
    redirect: 'follow'
  });
  if (!response.ok) {
    throw new Error(`Twilio media fetch failed with status ${response.status} for ${mediaUrl}`);
  }
  const contentType = response.headers.get('content-type') ?? undefined;
  const buffer = Buffer.from(await response.arrayBuffer());
  return { buffer, contentType };
}

async function findExistingFile({ fileRepo, organizationId, messageId, mediaIndex }) {
  return fileRepo.findFileByCommMessageMedia({ organizationId, messageId, mediaIndex });
}

export function startMmsFetchWorker({ fileRepo }) {
  if (!fileRepo) {
    throw new Error('startMmsFetchWorker: fileRepo is required');
  }

  const workerConnection = createWorkerConnection();
  const eventsConnection = createQueueConnection();

  const worker = new Worker(
    QUEUE_NAMES.MMS_FETCH,
    async (job) => {
      const {
        organizationId,
        messageId,
        twilioMessageSid,
        mediaIndex,
        mediaUrl,
        contentType: hintContentType
      } = job.data;

      const existing = await findExistingFile({ fileRepo, organizationId, messageId, mediaIndex });
      if (existing) {
        workerLogger.info('MMS media already persisted, skipping', {
          operation: 'queue.mms-fetch',
          event: 'skip_existing',
          fileId: String(existing.id),
          messageId: String(messageId),
          mediaIndex
        });
        return { fileId: String(existing.id), skipped: true };
      }

      const { buffer, contentType: fetchedContentType } = await fetchTwilioMedia({
        mediaUrl,
        accountSid: ENV.TWILIO_ACCOUNT_SID,
        authToken: ENV.TWILIO_AUTH_TOKEN
      });
      const effectiveContentType = hintContentType || fetchedContentType || 'application/octet-stream';
      const extension = pickExtension(effectiveContentType);
      const category = pickCategory(effectiveContentType);
      const s3Key = buildS3Key({ organizationId, twilioMessageSid, mediaIndex, extension });

      const bucket = ENV.AWS_BUCKET_NAME;
      const upload = new Upload({
        client: s3Client,
        params: {
          Bucket: bucket,
          Key: s3Key,
          Body: buffer,
          ContentType: effectiveContentType,
          ServerSideEncryption: 'AES256'
        }
      });
      await upload.done();

      const fileName = `mms-${twilioMessageSid}-${mediaIndex}.${extension}`;
      const record = await fileRepo.createFileRecord({
        organizationId,
        entityType: 'comm_message',
        entityId: messageId,
        fileName,
        fileDisplayName: `Inbound MMS attachment ${mediaIndex + 1}`,
        s3Key,
        fileSize: BigInt(buffer.length),
        fileType: effectiveContentType,
        fileExtension: extension,
        category,
        uploadedBy: null,
        uploadSource: 'mms_inbound',
        metadata: {
          twilioMessageSid,
          mediaIndex,
          twilioMediaUrl: mediaUrl
        }
      });

      return { fileId: String(record.id), skipped: false };
    },
    {
      connection: workerConnection,
      prefix: BULLMQ_PREFIX,
      concurrency: ENV.BULLMQ_CONCURRENCY_MMS_FETCH
    }
  );

  const queueEvents = new QueueEvents(QUEUE_NAMES.MMS_FETCH, { connection: eventsConnection, prefix: BULLMQ_PREFIX });

  worker.on('completed', (job, result) => {
    workerLogger.info('MMS fetch job completed', {
      operation: 'queue.mms-fetch',
      event: 'completed',
      jobId: job.id,
      attempt: job.attemptsMade,
      fileId: result?.fileId,
      skipped: result?.skipped ?? false
    });
  });

  worker.on('failed', (job, err) => {
    workerLogger.error('MMS fetch job failed', {
      operation: 'queue.mms-fetch',
      event: 'failed',
      jobId: job?.id,
      attempt: job?.attemptsMade,
      twilioMessageSid: job?.data?.twilioMessageSid,
      mediaIndex: job?.data?.mediaIndex,
      error: err.message
    });
  });

  worker.on('stalled', (jobId) => {
    workerLogger.warn('MMS fetch job stalled', {
      operation: 'queue.mms-fetch',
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
