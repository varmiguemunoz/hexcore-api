import { InvalidS3UrlError } from '../../domain/common.errors.js';

const MAX_PROXY_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const ALLOWED_CONTENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/bmp',
  'image/tiff',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'text/plain'
];

export class ProxyFileCommand {
  constructor({ getS3File, bucketName, awsRegion }) {
    this._getS3File = getS3File;
    this._bucketName = bucketName;
    this._awsRegion = awsRegion;
  }

  async execute({ url }) {
    if (!url) {
      throw new InvalidS3UrlError('URL parameter is required');
    }
    const { key } = this._validateAndNormalizeUrl(url);
    const fileData = await this._getS3File(key);
    this._validateContentType(fileData.contentType);

    const chunks = [];
    let totalBytes = 0;
    for await (const chunk of fileData.body) {
      totalBytes += chunk.length;
      if (totalBytes > MAX_PROXY_FILE_SIZE_BYTES) {
        throw new InvalidS3UrlError('File exceeds maximum allowed size');
      }
      chunks.push(chunk);
    }
    const buffer = Buffer.concat(chunks);

    return {
      buffer,
      contentType: fileData.contentType
    };
  }

  _validateAndNormalizeUrl(url) {
    const trimmedUrl = String(url).trim();
    if (!trimmedUrl) {
      throw new InvalidS3UrlError('URL parameter is required');
    }

    if (trimmedUrl.length > 2048) {
      throw new InvalidS3UrlError('URL is too long');
    }

    const parsed = this._validateAndParseUrl(trimmedUrl);
    this._validateNoCredentialsOrPort(parsed);
    this._validateHostIsNotPrivateOrLocal(parsed);
    this._validateS3Hostname(parsed);
    const key = this._extractAndValidateKey(parsed);

    return { parsed, key };
  }

  _validateAndParseUrl(url) {
    try {
      return new URL(url);
    } catch {
      throw new InvalidS3UrlError('Invalid URL format');
    }
  }

  _validateNoCredentialsOrPort(parsedUrl) {
    if (parsedUrl.username || parsedUrl.password) {
      throw new InvalidS3UrlError('URL credentials are not allowed');
    }

    if (parsedUrl.port) {
      throw new InvalidS3UrlError('Custom ports are not allowed');
    }

    if (parsedUrl.hash) {
      throw new InvalidS3UrlError('URL fragments are not allowed');
    }
  }

  _validateS3Hostname(parsedUrl) {
    const expected = `${this._bucketName}.s3.${this._awsRegion}.amazonaws.com`;

    if (parsedUrl.hostname !== expected) {
      throw new InvalidS3UrlError('Invalid S3 hostname');
    }

    if (parsedUrl.protocol !== 'https:') {
      throw new InvalidS3UrlError('Only HTTPS URLs are allowed');
    }
  }

  _validateHostIsNotPrivateOrLocal(parsedUrl) {
    const host = String(parsedUrl.hostname || '').toLowerCase();

    if (host === 'localhost' || host.endsWith('.localhost')) {
      throw new InvalidS3UrlError('Localhost is not allowed');
    }

    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      const octets = host.split('.').map((part) => Number(part));
      const [a, b] = octets;
      const isPrivate =
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168);

      if (isPrivate) {
        throw new InvalidS3UrlError('Private network hosts are not allowed');
      }
    }

    if (host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
      throw new InvalidS3UrlError('Private network hosts are not allowed');
    }
  }

  _extractAndValidateKey(parsedUrl) {
    const key = decodeURIComponent(parsedUrl.pathname).replace(/^\/+/, '');
    if (!key) {
      throw new InvalidS3UrlError('S3 object key is required');
    }

    if (key.length > 1024) {
      throw new InvalidS3UrlError('S3 object key is too long');
    }

    if (key.includes('..') || key.includes('\\') || /[\r\n\0]/.test(key)) {
      throw new InvalidS3UrlError('Invalid S3 object key');
    }

    return key;
  }

  _validateContentType(contentType) {
    const ct = String(contentType || '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const allowed = ALLOWED_CONTENT_TYPES.includes(ct);
    if (!allowed) {
      throw new InvalidS3UrlError('File type not allowed');
    }
  }
}
