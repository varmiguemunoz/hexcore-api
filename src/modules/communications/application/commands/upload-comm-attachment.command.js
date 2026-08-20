import { uploadToS3 } from '../../../../shared/infrastructure/storage/upload.service.js';
import { BadRequestError } from '../../../../shared/errors/app.error.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain'
]);

const ALLOWED_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'pdf',
  'doc',
  'docx',
  'csv',
  'xls',
  'xlsx',
  'txt'
]);

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const MAX_FILES_PER_REQUEST = 10;

function getExtension(filename = '') {
  const i = filename.lastIndexOf('.');
  return i >= 0 ? filename.slice(i + 1).toLowerCase() : '';
}

function assertFileType(file) {
  const mime = String(file?.mimetype || file?.type || '').toLowerCase();
  const filename = String(file?.filename || file?.originalname || file?.name || '');
  const ext = getExtension(filename);

  if (!ALLOWED_MIME_TYPES.has(mime) && !ALLOWED_EXTENSIONS.has(ext)) {
    throw new BadRequestError(`Unsupported file type '${mime || ext}'. Allowed: ${[...ALLOWED_EXTENSIONS].join(', ')}`);
  }
}

export class UploadCommAttachmentCommand {
  async execute({ files, organizationId }) {
    if (!organizationId) throw new BadRequestError('organizationId is required');

    if (!files || files.length === 0) {
      throw new BadRequestError('At least one file is required');
    }

    if (files.length > MAX_FILES_PER_REQUEST) {
      throw new BadRequestError(`Maximum ${MAX_FILES_PER_REQUEST} files per upload`);
    }

    const results = await Promise.all(
      files.map(async (file) => {
        assertFileType(file);

        const filename = String(file?.filename || file?.originalname || file?.name || 'file');
        const contentType = String(file?.mimetype || file?.type || 'application/octet-stream');

        const url = await uploadToS3(file);

        return { url, filename, contentType };
      })
    );

    return results;
  }
}
