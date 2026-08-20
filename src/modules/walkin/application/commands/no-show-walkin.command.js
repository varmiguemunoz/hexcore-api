import { WalkinEntity, WalkinStatus } from '../../domain/walkin.entity.js';
import { WalkinNotFoundError } from '../../domain/walkin.errors.js';

export class NoShowWalkinCommand {
  constructor({ walkinQueueRepo, walkinActivityRepo }) {
    this._queueRepo = walkinQueueRepo;
    this._activityRepo = walkinActivityRepo;
  }

  async execute({ id, organizationId, userId }) {
    const entry = await this._queueRepo.findEntryById(id, organizationId);
    if (!entry) throw new WalkinNotFoundError();

    WalkinEntity.assertTransition(entry.status, WalkinStatus.NO_SHOW);

    const updated = await this._queueRepo.updateEntry(id, {
      status: WalkinStatus.NO_SHOW,
      updatedBy: userId
    });

    await this._activityRepo.logActivity({
      organizationId,
      entityId: id,
      action: 'walkin_no_show',
      userId,
      description: 'Walk-in marked as no-show'
    });

    return updated;
  }
}
