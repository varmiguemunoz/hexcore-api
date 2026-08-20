import { pipeline } from 'node:stream/promises';
import fs, { promises as fsp } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NoFileProvidedError, InvalidFileTypeError } from '../../domain/common.errors.js';
import { BadRequestError } from '../../../../shared/errors/app.error.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain'
]);

const ALLOWED_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'pdf', 'doc', 'docx', 'csv', 'xls', 'xlsx', 'txt']);

const VALID_ENTITY_TYPES = new Set(['lead', 'case', 'contact', 'company', 'partner', 'clinic', 'user', 'organization']);
const VALID_CATEGORIES = new Set(['medical_record', 'hippa_release', 'billing', 'other']);

export class UploadFileToS3Command {
  constructor({ s3UploadQueue }) {
    this._s3UploadQueue = s3UploadQueue;
  }

  async execute({
    file,
    organizationId,
    userId,
    entityType = 'organization',
    entityId,
    category = 'other',
    fileDisplayName
  }) {
    if (!file) throw new NoFileProvidedError('No file provided');
    if (!organizationId) throw new BadRequestError('organizationId is required');
    if (!userId) throw new BadRequestError('userId is required');

    this.#validateFileType(file);

    const resolvedEntityType = this.#resolveEntityType(entityType);
    const resolvedEntityId = this.#resolveEntityId(entityId, organizationId, resolvedEntityType);
    const resolvedCategory = this.#resolveCategory(category);

    const { fileName, fileType, fileExtension } = this.#extractFileMetadata(file);

    const tempFilePath = path.join(os.tmpdir(), `cb-upload-${Date.now()}-${Math.round(Math.random() * 1e9)}`);

    await pipeline(file.file, fs.createWriteStream(tempFilePath));

    const { size: fileSize } = await fsp.stat(tempFilePath);

    const job = await this._s3UploadQueue.add({
      tempFilePath,
      mimetype: fileType,
      originalFilename: fileName,
      organizationId,
      userId,
      entityType: resolvedEntityType,
      entityId: resolvedEntityId,
      category: resolvedCategory,
      fileDisplayName: fileDisplayName || fileName,
      fileName,
      fileExtension,
      fileSize
    });

    return { jobId: job.id, status: 'queued' };
  }

  #validateFileType(file) {
    const mime = String(file?.mimetype || file?.type || '').toLowerCase();
    const fileName = String(file?.filename || file?.originalname || file?.name || '');
    const extension = this.#getExtension(fileName);

    if (!ALLOWED_MIME_TYPES.has(mime) && !ALLOWED_EXTENSIONS.has(extension)) {
      throw new InvalidFileTypeError(`Unsupported file type. Allowed: ${[...ALLOWED_EXTENSIONS].join(', ')}`);
    }
  }

  #resolveEntityType(entityType) {
    const value = String(entityType || 'organization').trim();
    if (!VALID_ENTITY_TYPES.has(value)) {
      throw new BadRequestError(`Invalid entityType "${value}". Allowed: ${[...VALID_ENTITY_TYPES].join(', ')}`);
    }
    return value;
  }

  #resolveEntityId(entityId, organizationId, entityType) {
    const raw = entityId ?? (entityType === 'organization' ? organizationId : null);
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 1) {
      throw new BadRequestError('entityId must be a positive integer');
    }
    return parsed;
  }

  #resolveCategory(category) {
    const value = String(category || 'other').trim();
    if (!VALID_CATEGORIES.has(value)) {
      throw new BadRequestError(`Invalid category "${value}". Allowed: ${[...VALID_CATEGORIES].join(', ')}`);
    }

    const enumMapping = {
      medical_record: 'medical_records',
      hippa_release: 'legal_documents',
      billing: 'financial'
    };

    return enumMapping[value] || value;
  }

  #extractFileMetadata(file) {
    const fileName = String(file?.filename || file?.originalname || file?.name || 'file');
    const fileType = String(file?.mimetype || file?.type || 'application/octet-stream');
    const fileExtension = this.#getExtension(fileName) || 'bin';
    return { fileName, fileType, fileExtension };
  }

  #getExtension(filename = '') {
    const i = filename.lastIndexOf('.');
    return i >= 0 ? filename.slice(i + 1).toLowerCase() : '';
  }
}
