import { WalkinEntity } from '../../domain/walkin.entity.js';
import { WalkinAlreadyLinkedError, WalkinNotFoundError, WalkinTerminalStateError } from '../../domain/walkin.errors.js';
import { NotFoundError } from '../../../../shared/errors/app.error.js';

export class AssignPatientCommand {
  constructor({ walkinQueueRepo, walkinActivityRepo, prisma }) {
    this._queueRepo = walkinQueueRepo;
    this._activityRepo = walkinActivityRepo;
    this._prisma = prisma;
  }

  async execute({ id, organizationId, patientId, userId }) {
    const entry = await this._queueRepo.findEntryById(id, organizationId);
    if (!entry) throw new WalkinNotFoundError();
    if (WalkinEntity.isTerminal(entry.status)) throw new WalkinTerminalStateError();
    if (entry.patientId && entry.patientId !== patientId) throw new WalkinAlreadyLinkedError('patient');

    const patient = await this._prisma.patient.findFirst({
      where: { id: patientId, organizationId, deletedAt: null },
      select: { id: true, firstName: true, lastName: true }
    });
    if (!patient) throw new NotFoundError('Patient not found');

    const updated = await this._queueRepo.updateEntry(id, {
      patientId,
      guestFirstName: null,
      guestLastName: null,
      updatedBy: userId
    });

    await this._activityRepo.logActivity({
      organizationId,
      entityId: id,
      action: 'walkin_patient_assigned',
      userId,
      description: `Walk-in linked to patient ${patient.firstName} ${patient.lastName}`
    });

    return updated;
  }
}
