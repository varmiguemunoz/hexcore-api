import { getPrismaClient, normalizeRecords } from './case-repository.helpers.js';

export class CaseFileRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async syncCaseFiles({ organizationId, caseId, attachments, userId }, options = {}) {
    if (!attachments || !Array.isArray(attachments)) return [];

    const prisma = getPrismaClient(this._prisma, options.transaction);
    const results = [];
    const keepIds = new Set();

    for (const attachment of attachments) {
      if (attachment.caseFileId) {
        keepIds.add(attachment.caseFileId);
        results.push(attachment);
        continue;
      }

      let s3Key,
        documentName,
        originalFilename,
        mimeType,
        fileSizeBytes,
        categoryId = null;

      if (attachment.id) {
        const fileRecord = await prisma.file.findUnique({ where: { id: attachment.id } });
        if (fileRecord) {
          s3Key = fileRecord.s3Key;
          documentName =
            attachment.fileDisplayName || attachment.fileName || fileRecord.fileDisplayName || fileRecord.fileName;
          originalFilename = fileRecord.fileName;
          mimeType = fileRecord.fileType;
          fileSizeBytes = fileRecord.fileSize;

          if (attachment.category) {
            // Map File.category enum values to CaseFileCategory.code values
            const categoryCodeMap = {
              medical_records: 'medical_records',
              medical_record: 'medical_records',
              legal_documents: 'legal_documents',
              hippa_release: 'legal_documents',
              financial: 'billing_invoices',
              billing: 'billing_invoices',
              other: 'other'
            };
            const categoryCode = categoryCodeMap[attachment.category] || attachment.category;
            const cat = await prisma.caseFileCategory.findFirst({
              where: { organizationId, code: categoryCode }
            });
            if (cat) categoryId = cat.id;
          }
        }
      } else if (attachment.s3Key) {
        s3Key = attachment.s3Key;
        documentName = attachment.documentName || attachment.fileName;
        originalFilename = attachment.originalFilename || attachment.fileName;
        mimeType = attachment.mimeType;
        fileSizeBytes = attachment.fileSizeBytes;
      }

      if (!s3Key) continue;

      const existing = await prisma.caseFile.findFirst({
        where: { caseId, s3Key }
      });

      if (existing) {
        keepIds.add(existing.id);
        results.push(existing);
        continue;
      }

      const newFile = await prisma.caseFile.create({
        data: {
          organizationId,
          caseId,
          documentName: documentName || 'Unnamed File',
          originalFilename: originalFilename || 'Unnamed File',
          mimeType: mimeType || 'application/octet-stream',
          s3Key: s3Key,
          fileSizeBytes: fileSizeBytes ? BigInt(fileSizeBytes) : null,
          uploadedBy: userId,
          categoryId
        }
      });
      keepIds.add(newFile.id);
      results.push(newFile);
    }

    // Soft delete any files that are currently linked to this case but are NOT in the keepIds set
    await prisma.caseFile.updateMany({
      where: {
        organizationId,
        caseId,
        id: { notIn: Array.from(keepIds) }
      },
      data: {
        deletedAt: new Date(),
        deletedBy: userId
      }
    });

    return results;
  }

  async findCaseFilesForDeletionByCaseId({ organizationId, caseId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return normalizeRecords(
      await prisma.caseFile.findMany({
        where: {
          organizationId,
          caseId
        },
        select: {
          id: true,
          documentName: true,
          originalFilename: true,
          s3Key: true,
          mimeType: true,
          createdAt: true
        },
        orderBy: { createdAt: 'asc' }
      })
    );
  }

  async deleteAccessLogsByCaseId({ organizationId, caseId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    await prisma.caseFileAccessLog.deleteMany({
      where: {
        caseFile: { caseId, organizationId }
      }
    });
  }

  async deleteCaseFilesByCaseId({ organizationId, caseId }, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    const result = await prisma.caseFile.deleteMany({
      where: { organizationId, caseId }
    });
    return result.count;
  }

  async findCaseFileById({ organizationId, caseId, caseFileId }) {
    return this._prisma.caseFile.findFirst({
      where: { id: caseFileId, organizationId, caseId, deletedAt: null }
    });
  }

  async logAccess({ organizationId, caseFileId, userId, action, ipAddress, userAgent }) {
    await this._prisma.caseFileAccessLog.create({
      data: {
        organizationId,
        caseFileId,
        userId: userId ?? null,
        action,
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? null
      }
    });
  }
}
