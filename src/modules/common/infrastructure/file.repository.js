import { getPrismaClient } from './common-repository.helpers.js';

export class FileRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async createFileRecord(data, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.file.create({ data });
  }

  async findFileById({ fileId, organizationId }) {
    return this._prisma.file.findFirst({
      where: { id: fileId, organizationId }
    });
  }

  async softDeleteFile(fileId, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.file.updateMany({
      where: { id: fileId },
      data: { deletedAt: new Date() }
    });
  }

  async updateFileCategory(fileId, category, options = {}) {
    const prisma = getPrismaClient(this._prisma, options.transaction);
    return prisma.file.updateMany({ where: { id: fileId }, data: { category } });
  }

  async findFileByCommMessageMedia({ organizationId, messageId, mediaIndex }) {
    return this._prisma.file.findFirst({
      where: {
        organizationId,
        entityType: 'comm_message',
        entityId: Number(messageId),
        metadata: { path: ['mediaIndex'], equals: mediaIndex }
      }
    });
  }
}
