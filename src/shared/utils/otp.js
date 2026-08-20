import { redisClient } from '../infrastructure/redis/redis.client.js';
import { InvalidOtpError } from '../errors/app.error.js';

/**
 * Valida y consume un OTP de Redis.
 * Lanza InvalidOtpError si no existe o no coincide.
 */
export async function validateOtp({ key, otp }) {
  const raw = await redisClient.get(key);
  if (!raw) throw new InvalidOtpError();

  const stored = JSON.parse(raw);
  const storedOtp = Number(stored.otp);
  const inputOtp = Number(otp);

  if (storedOtp !== inputOtp) throw new InvalidOtpError();

  // Consumir OTP — solo se puede usar una vez
  await redisClient.del(key);

  return stored;
}

export function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000);
}
