// import { isFeatureEnabled } from '../../../../shared/utils/feature-toggle.js';
import { WalkinEntity, WalkinStatus } from '../../domain/walkin.entity.js';
// import { WalkinFeatureDisabledError } from '../../domain/walkin.errors.js';

export class CheckInWalkinCommand {
  constructor({ walkinQueueRepo, walkinActivityRepo }) {
    this._queueRepo = walkinQueueRepo;
    this._activityRepo = walkinActivityRepo;
  }

  async execute({ organizationId, clinicLocationId, firstName, lastName, phone, reasonForVisit }) {
    //     const organization = await this._queueRepo.findOrganization(organizationId);
    //     if (!organization) throw new WalkinFeatureDisabledError();
    //     if (!isFeatureEnabled(organization, 'walkinEnabled')) throw new WalkinFeatureDisabledError();
    // //
    const guest = WalkinEntity.normalizeGuestInput({ firstName, lastName, phone });

    let patientId = null;
    if (guest.guestPhone) {
      const patient = await this._queueRepo.findPatientByPhone(organizationId, guest.guestPhone);
      if (patient) patientId = patient.id;
    }

    const entry = await this._queueRepo.createEntry({
      organizationId,
      clinicLocationId,
      status: WalkinStatus.WAITING,
      checkInSource: 'ipad',
      patientId,
      guestFirstName: patientId ? null : guest.guestFirstName || null,
      guestLastName: patientId ? null : guest.guestLastName || null,
      guestPhone: guest.guestPhone || null,
      reasonForVisit: reasonForVisit ? String(reasonForVisit).trim().slice(0, 1000) : null
    });

    await this._activityRepo.logActivity({
      organizationId,
      entityId: entry.id,
      action: 'walkin_checked_in',
      description: patientId
        ? `Existing patient checked in via walk-in (patient #${patientId})`
        : `Guest walk-in check-in: ${guest.guestFirstName || ''} ${guest.guestLastName || ''}`.trim()
    });

    return entry;
  }
}
