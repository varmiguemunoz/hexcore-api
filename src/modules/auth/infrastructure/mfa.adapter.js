import crypto from 'crypto';
import { generateSecret, generateURI, verifySync } from 'otplib';
import QRCode from 'qrcode';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const TAG_LENGTH = 16;

const getEncryptionKey = () => {
  const key = process.env.MFA_ENCRYPTION_KEY;
  if (!key) throw new Error('MFA_ENCRYPTION_KEY environment variable is not set.');
  const buf = Buffer.from(key, 'hex');
  if (buf.length !== 32) throw new Error('MFA_ENCRYPTION_KEY must be a 32-byte hex string (64 hex characters).');
  return buf;
};

export const mfaAdapter = {
  generateSecret() {
    return generateSecret();
  },

  async generateQrCode(secret, email, issuer = 'hexcore') {
    const otpAuthUrl = generateURI({ issuer, label: email, secret, strategy: 'totp' });
    const qrCodeUrl = await QRCode.toDataURL(otpAuthUrl);
    return qrCodeUrl;
  },

  verifyOtp(secret, otp) {
    return verifySync({ token: otp, secret, strategy: 'totp', epochTolerance: 1 });
  },

  encryptSecret(plaintext) {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, encrypted]).toString('base64');
  },

  decryptSecret(ciphertext) {
    const key = getEncryptionKey();
    const buf = Buffer.from(ciphertext, 'base64');
    const iv = buf.subarray(0, IV_LENGTH);
    const tag = buf.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
    const encrypted = buf.subarray(IV_LENGTH + TAG_LENGTH);
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    return decipher.update(encrypted) + decipher.final('utf8');
  }
};
