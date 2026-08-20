import { WalkinEntity, WalkinStatus } from '../../domain/walkin.entity.js';
import { WalkinNotFoundError } from '../../domain/walkin.errors.js';

export class CancelWalkinCommand {
  constructor({ walkinQueueRepo, walkinActivityRepo }) {
    this._queueRepo = walkinQueueRepo;
    this._activityRepo = walkinActivityRepo;
  }

  async execute({ id, organizationId, userId, reason }) {
    const entry = await this._queueRepo.findEntryById(id, organizationId);
    if (!entry) throw new WalkinNotFoundError();

    WalkinEntity.assertTransition(entry.status, WalkinStatus.CANCELLED);

    const cleanReason = typeof reason === 'string' ? reason.trim().slice(0, 255) : null;

    const updated = await this._queueRepo.updateEntry(id, {
      status: WalkinStatus.CANCELLED,
      cancelledAt: new Date(),
      cancellationReason: cleanReason || null,
      updatedBy: userId
    });

    await this._activityRepo.logActivity({
      organizationId,
      entityId: id,
      action: 'walkin_cancelled',
      userId,
      description: cleanReason ? `Walk-in cancelled: ${cleanReason}` : 'Walk-in cancelled'
    });

    return updated;
  }
}
