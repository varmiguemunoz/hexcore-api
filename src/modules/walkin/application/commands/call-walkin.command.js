import { WalkinEntity, WalkinStatus } from '../../domain/walkin.entity.js';
import { WalkinNotFoundError } from '../../domain/walkin.errors.js';

export class CallWalkinCommand {
  constructor({ walkinQueueRepo, walkinActivityRepo }) {
    this._queueRepo = walkinQueueRepo;
    this._activityRepo = walkinActivityRepo;
  }

  async execute({ id, organizationId, providerId, userId }) {
    const entry = await this._queueRepo.findEntryById(id, organizationId);
    if (!entry) throw new WalkinNotFoundError();

    WalkinEntity.assertTransition(entry.status, WalkinStatus.IN_SERVICE);

    const now = new Date();
    const updated = await this._queueRepo.updateEntry(id, {
      status: WalkinStatus.IN_SERVICE,
      calledAt: now,
      serviceStartedAt: now,
      providerId: providerId ?? entry.providerId ?? null,
      updatedBy: userId
    });

    await this._activityRepo.logActivity({
      organizationId,
      entityId: id,
      action: 'walkin_called',
      userId,
      description: providerId ? `Walk-in called by provider #${providerId}` : 'Walk-in called'
    });

    return updated;
  }
}
