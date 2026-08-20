import crypto from 'crypto';

const TOKEN_BYTES = 32;

export const WalkinDeviceEntity = {
  // Generates a 64-char hex token. Returned to the admin once on device creation.
  generateRawToken() {
    return crypto.randomBytes(TOKEN_BYTES).toString('hex');
  },

  hashToken(rawToken) {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  },

  deriveStatus(device) {
    if (!device) return null;
    if (device.revokedAt) return 'revoked';
    return 'active';
  }
};
