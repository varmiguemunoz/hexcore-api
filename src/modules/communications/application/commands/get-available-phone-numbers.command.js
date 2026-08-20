import { searchAvailablePhoneNumbers } from '../../../../shared/infrastructure/sms/twilio-trusthub.client.js';

export class GetAvailablePhoneNumbersCommand {
  async execute({ areaCode, limit = 20 }) {
    const numbers = await searchAvailablePhoneNumbers({ areaCode, limit });
    return { data: numbers };
  }
}
