import { FileNotFoundError } from '../../domain/common.errors.js';

export class DeleteFileCommand {
  constructor({ fileRepo }) {
    this._commonRepo = fileRepo;
  }

  async execute({ fileId, organizationId }) {
    const file = await this._commonRepo.findFileById({ fileId, organizationId });

    if (!file) {
      throw new FileNotFoundError();
    }

    await this._commonRepo.softDeleteFile(fileId);
  }
}
