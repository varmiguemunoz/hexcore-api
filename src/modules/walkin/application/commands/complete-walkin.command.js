import { WalkinEntity, WalkinStatus } from '../../domain/walkin.entity.js';
import { WalkinAlreadyLinkedError, WalkinNotFoundError } from '../../domain/walkin.errors.js';

export class CompleteWalkinCommand {
  constructor({ walkinQueueRepo, walkinActivityRepo }) {
    this._queueRepo = walkinQueueRepo;
    this._activityRepo = walkinActivityRepo;
  }

  async execute({ id, organizationId, userId, resultingAppointmentId }) {
    const entry = await this._queueRepo.findEntryById(id, organizationId);
    if (!entry) throw new WalkinNotFoundError();

    WalkinEntity.assertTransition(entry.status, WalkinStatus.COMPLETED);

    if (
      resultingAppointmentId &&
      entry.resultingAppointmentId &&
      entry.resultingAppointmentId !== resultingAppointmentId
    ) {
      throw new WalkinAlreadyLinkedError('appointment');
    }

    const updated = await this._queueRepo.updateEntry(id, {
      status: WalkinStatus.COMPLETED,
      completedAt: new Date(),
      resultingAppointmentId: resultingAppointmentId ?? entry.resultingAppointmentId ?? null,
      updatedBy: userId
    });

    await this._activityRepo.logActivity({
      organizationId,
      entityId: id,
      action: 'walkin_completed',
      userId,
      description: resultingAppointmentId
        ? `Walk-in completed and linked to appointment #${resultingAppointmentId}`
        : 'Walk-in completed'
    });

    return updated;
  }
}
