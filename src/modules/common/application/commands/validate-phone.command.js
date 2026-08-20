import { InvalidPhoneFormatError } from '../../domain/common.errors.js';

export class ValidatePhoneCommand {
  constructor({ searchRepo }) {
    this._commonRepo = searchRepo;
  }

  async execute({ organizationId, phone, excludeContactId }) {
    const phoneRegex = /^[\d\s\-\(\)\+\.]{10,20}$/;
    const isValidFormat = phoneRegex.test(phone);

    if (!isValidFormat) {
      throw new InvalidPhoneFormatError();
    }

    const isAvailable = await this._commonRepo.isPhoneAvailable({ organizationId, phone, excludeContactId });

    return {
      phone,
      isValid: isValidFormat,
      isAvailable,
      message: isAvailable ? 'Phone number is available' : 'Phone number is already in use'
    };
  }
}
