import { Upload } from '@aws-sdk/lib-storage';
import { GetObjectCommand, DeleteObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { s3Client } from '../aws/s3.client.js';
import { ENV } from '../config/env.js';

function randomKey(originalName) {
  const safeName = (originalName || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
  return `uploads/${Date.now()}-${Math.round(Math.random() * 1e9)}-${safeName}`;
}

export async function uploadBufferToS3(
  buffer,
  filename,
  contentType = 'application/octet-stream',
  keyPrefix = 'uploads'
) {
  const safeName = (filename || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `${keyPrefix}/${Date.now()}-${Math.round(Math.random() * 1e9)}-${safeName}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: ENV.AWS_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: contentType
    })
  );

  return { key };
}

export async function uploadToS3(file) {
  if (!file?.file) throw new Error('File stream unavailable');

  const contentType = file.mimetype || file.type || 'application/octet-stream';
  const key = randomKey(file.filename || file.originalname || 'file');

  const upload = new Upload({
    client: s3Client,
    params: {
      Bucket: ENV.AWS_BUCKET_NAME,
      Key: key,
      Body: file.file,
      ContentType: contentType
    }
  });

  await upload.done();

  return `https://${ENV.AWS_BUCKET_NAME}.s3.${ENV.AWS_REGION}.amazonaws.com/${key}`;
}

export async function deleteFromS3(url) {
  if (!url) return;

  const key = extractKeyFromUrl(url);
  if (!key) return;

  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: ENV.AWS_BUCKET_NAME,
      Key: key
    })
  );
}

function extractKeyFromUrl(url) {
  try {
    const u = new URL(url);
    return u.pathname.replace(/^\//, '');
  } catch {
    // fallback assume key only
    return url;
  }
}

export async function getS3File(urlOrKey) {
  const key = extractKeyFromUrl(urlOrKey);
  const response = await s3Client.send(
    new GetObjectCommand({
      Bucket: ENV.AWS_BUCKET_NAME,
      Key: key
    })
  );

  return {
    body: response.Body,
    contentType: response.ContentType || 'application/octet-stream'
  };
}
