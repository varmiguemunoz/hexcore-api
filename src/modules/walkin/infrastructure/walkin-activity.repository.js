import { getPrismaClient } from './walkin-repository.helpers.js';

export class WalkinActivityRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async logActivity(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return prisma.activity.create({
      data: { entityType: 'walkin', ...data }
    });
  }
}
