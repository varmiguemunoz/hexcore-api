import { S3Client } from '@aws-sdk/client-s3';
import { ENV } from '../config/env.js';

const clientConfig = {
  region: ENV.AWS_REGION
};

if (ENV.AWS_ACCESS_KEY_ID && ENV.AWS_SECRET_ACCESS_KEY) {
  clientConfig.credentials = {
    accessKeyId:     ENV.AWS_ACCESS_KEY_ID,
    secretAccessKey: ENV.AWS_SECRET_ACCESS_KEY
  };
}

export const s3Client = new S3Client(clientConfig); 