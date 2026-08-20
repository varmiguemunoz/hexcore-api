import { WalkinDeviceEntity } from '../../domain/walkin-device.entity.js';
import { ClinicLocationNotFoundError } from '../../domain/walkin.errors.js';

export class CreateWalkinDeviceCommand {
  constructor({ walkinDeviceRepo, walkinQueueRepo, walkinActivityRepo }) {
    this._deviceRepo = walkinDeviceRepo;
    this._queueRepo = walkinQueueRepo;
    this._activityRepo = walkinActivityRepo;
  }

  async execute({ organizationId, clinicLocationId, label, role, userId }) {
    const location = await this._queueRepo.findClinicLocation(clinicLocationId, organizationId);
    if (!location) throw new ClinicLocationNotFoundError();

    // Default to kiosk for backwards compatibility (existing iPad-paste flow).
    const deviceRole = role === 'staff' ? 'staff' : 'kiosk';

    // Generate raw token and store its hash. Raw token is returned ONCE to the
    // admin and never retrievable again.
    let attempt = 0;
    let device = null;
    let rawToken = null;
    while (attempt < 5 && !device) {
      rawToken = WalkinDeviceEntity.generateRawToken();
      const tokenHash = WalkinDeviceEntity.hashToken(rawToken);
      try {
        device = await this._deviceRepo.createDevice({
          organizationId,
          clinicLocationId,
          tokenHash,
          rawToken,
          label: label || null,
          role: deviceRole
        });
      } catch (err) {
        if (err?.code === 'P2002') {
          attempt += 1;
          continue;
        }
        throw err;
      }
    }

    await this._activityRepo.logActivity({
      organizationId,
      entityId: device.id,
      action: 'walkin_device_created',
      userId,
      description: `Walk-in ${deviceRole} device created for ${location.name}`
    });

    return {
      id: device.id,
      clinicLocationId: device.clinicLocationId,
      clinicLocationName: device.clinicLocation?.name || null,
      label: device.label,
      role: device.role,
      token: rawToken, // shown once
      status: WalkinDeviceEntity.deriveStatus(device),
      createdAt: device.createdAt
    };
  }
}
