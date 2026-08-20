import { extractSingleMultipartUpload } from '../../../shared/utils/extract-files.js';

export class FileController {
  constructor({
    uploadFileCommand,
    uploadFileToS3Command,
    getUploadJobStatusQuery,
    deleteFileCommand,
    proxyFileCommand
  }) {
    this._uploadFile = uploadFileCommand;
    this._uploadFileToS3 = uploadFileToS3Command;
    this._getUploadJobStatus = getUploadJobStatusQuery;
    this._deleteFile = deleteFileCommand;
    this._proxyFile = proxyFileCommand;

    this.uploadFile = this.uploadFile.bind(this);
    this.uploadFileToS3 = this.uploadFileToS3.bind(this);
    this.getUploadJobStatus = this.getUploadJobStatus.bind(this);
    this.deleteFile = this.deleteFile.bind(this);
    this.proxyFile = this.proxyFile.bind(this);
  }

  async uploadFile(request, reply) {
    const { organizationId, userId } = request.redisData;
    const data = await this._uploadFile.execute({
      organizationId,
      userId,
      file: request.file,
      entityType: request.body.entityType,
      entityId: request.body.entityId,
      category: request.body.category
    });
    return reply.code(201).send({ success: true, message: 'File uploaded successfully', data });
  }

  async uploadFileToS3(request, reply) {
    const { organizationId, userId } = request.redisData;
    const { file, fields } = await extractSingleMultipartUpload(request);

    if (!file) {
      return reply.code(400).send({ success: false, message: 'No file provided' });
    }

    const data = await this._uploadFileToS3.execute({
      file,
      organizationId,
      userId,
      entityType: fields.entityType,
      entityId: fields.entityId,
      category: fields.category,
      fileDisplayName: fields.fileDisplayName
    });

    return reply.code(202).send({ success: true, message: 'File upload queued', ...data });
  }

  async getUploadJobStatus(request, reply) {
    const data = await this._getUploadJobStatus.execute({ jobId: request.params.jobId });
    return reply.code(200).send({ success: true, data });
  }

  async deleteFile(request, reply) {
    const { organizationId } = request.redisData;
    const fileId = parseInt(request.params.id, 10);
    const data = await this._deleteFile.execute({ fileId, organizationId });
    return reply.code(200).send({ success: true, message: 'File deleted successfully', data });
  }

  async proxyFile(request, reply) {
    const rawLabel = String(request.query.label || '')
      .replace(/[\r\n"]/g, '')
      .trim();
    const isRaw = request.query.raw === '1';

    if (rawLabel && !isRaw) {
      const basePath = request.url.split('?')[0];
      const innerUrl = `${basePath}?url=${encodeURIComponent(String(request.query.url))}&raw=1`;
      const safeTitle = rawLabel.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const dotIndex = rawLabel.lastIndexOf('.');
      const fileExt = dotIndex >= 0 ? rawLabel.slice(dotIndex + 1).toLowerCase() : '';
      const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(fileExt);
      const bodyStyle = isImage
        ? 'display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f0f0f0'
        : 'overflow:hidden';
      const embedStyle = isImage
        ? 'max-width:100%;max-height:100vh'
        : 'display:block;width:100%;height:100vh;border:none';
      const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${safeTitle}</title><style>*{margin:0;padding:0}html,body{width:100%;height:100%}body{${bodyStyle}}embed{${embedStyle}}</style></head><body><embed src="${innerUrl}"></body></html>`;
      return reply.header('Content-Type', 'text/html; charset=utf-8').send(html);
    }

    const { buffer, contentType } = await this._proxyFile.execute({ url: request.query.url });
    return reply
      .header('Content-Type', contentType)
      .header('Cache-Control', 'public, max-age=31536000')
      .header('Access-Control-Allow-Origin', '*')
      .header('Cross-Origin-Resource-Policy', 'cross-origin')
      .send(buffer);
  }
}
