import { WalkinDeviceEntity } from '../../domain/walkin-device.entity.js';

export class GetWalkinDevicesQuery {
  constructor({ walkinDeviceRepo }) {
    this._deviceRepo = walkinDeviceRepo;
  }

  async execute({ organizationId, clinicLocationId }) {
    const devices = await this._deviceRepo.findDevicesByOrganization({ organizationId, clinicLocationId });

    return devices.map((d) => ({
      id: d.id,
      clinicLocationId: d.clinicLocationId,
      clinicLocationName: d.clinicLocation?.name || null,
      label: d.label,
      role: d.role,
      status: WalkinDeviceEntity.deriveStatus(d),
      // Only expose raw token for active (non-revoked) devices — needed for QR regeneration.
      token: d.revokedAt ? null : d.rawToken || null,
      lastSeenAt: d.lastSeenAt,
      revokedAt: d.revokedAt,
      createdAt: d.createdAt
    }));
  }
}
