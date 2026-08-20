import { InvalidEmailFormatError } from '../../domain/common.errors.js';

export class ValidateEmailCommand {
  constructor({ searchRepo }) {
    this._commonRepo = searchRepo;
  }

  async execute({ email, excludeUserId }) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValidFormat = emailRegex.test(email);

    if (!isValidFormat) {
      throw new InvalidEmailFormatError();
    }

    const isAvailable = await this._commonRepo.isEmailAvailable({ email, excludeUserId });

    return {
      email,
      isValid: isValidFormat,
      isAvailable,
      message: isAvailable ? 'Email is available' : 'Email is already in use'
    };
  }
}
