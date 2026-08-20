import { WalkinDeviceNotFoundError } from '../../domain/walkin.errors.js';
import { WalkinDeviceEntity } from '../../domain/walkin-device.entity.js';

export class RevokeWalkinDeviceCommand {
  constructor({ walkinDeviceRepo, walkinActivityRepo }) {
    this._deviceRepo = walkinDeviceRepo;
    this._activityRepo = walkinActivityRepo;
  }

  async execute({ deviceId, organizationId, userId }) {
    const device = await this._deviceRepo.findDeviceById(deviceId, organizationId);
    if (!device) throw new WalkinDeviceNotFoundError();
    if (device.revokedAt) {
      return {
        id: device.id,
        status: WalkinDeviceEntity.deriveStatus(device),
        revokedAt: device.revokedAt
      };
    }

    const updated = await this._deviceRepo.revokeDevice(deviceId);

    await this._activityRepo.logActivity({
      organizationId,
      entityId: updated.id,
      action: 'walkin_device_revoked',
      userId,
      description: `Walk-in device revoked (${updated.clinicLocation?.name || `location ${updated.clinicLocationId}`})`
    });

    return {
      id: updated.id,
      status: WalkinDeviceEntity.deriveStatus(updated),
      revokedAt: updated.revokedAt
    };
  }
}
