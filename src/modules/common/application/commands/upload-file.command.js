import { NoFileProvidedError } from '../../domain/common.errors.js';

export class UploadFileCommand {
  constructor({ fileRepo, baseUrl }) {
    this._commonRepo = fileRepo;
    this._baseUrl = baseUrl;
  }

  async execute({ organizationId, userId, file, entityType, entityId, category }) {
    if (!file) {
      throw new NoFileProvidedError();
    }

    const fileRecord = await this._commonRepo.createFileRecord({
      organizationId,
      fileName: file.originalname,
      fileSize: file.size,
      fileType: file.mimetype,
      s3Key: `/uploads/${organizationId}/${file.filename}`, // `filePath` renamed to `s3Key` in schema
      entityType,
      entityId,
      category: category || 'general',
      uploadedBy: userId
    });

    return {
      fileId: fileRecord.id,
      fileName: fileRecord.fileName,
      fileSize: fileRecord.fileSize,
      fileType: fileRecord.fileType,
      fileUrl: `${this._baseUrl}${fileRecord.s3Key}`, // `filePath` renamed to `s3Key`
      category: fileRecord.category,
      uploadedBy: userId,
      uploadedAt: fileRecord.createdAt
    };
  }
}
