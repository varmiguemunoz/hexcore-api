import { WalkinStatus } from '../../domain/walkin.entity.js';

const ACTIVE_STATUSES = [WalkinStatus.WAITING, WalkinStatus.IN_SERVICE];

export class GetWalkinQueueQuery {
  constructor({ walkinQueueRepo }) {
    this._queueRepo = walkinQueueRepo;
  }

  async execute({ organizationId, clinicLocationId, providerId, status, page = 1, limit = 50 }) {
    let statusFilter;
    if (status === 'all') {
      statusFilter = undefined;
    } else if (typeof status === 'string' && status) {
      statusFilter = status;
    } else {
      statusFilter = ACTIVE_STATUSES;
    }

    const { count, rows } = await this._queueRepo.findQueue({
      organizationId,
      clinicLocationId,
      providerId,
      status: statusFilter,
      page,
      limit
    });

    return { count, page, limit, items: rows };
  }
}
