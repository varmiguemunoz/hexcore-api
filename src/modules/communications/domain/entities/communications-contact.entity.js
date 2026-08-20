import {
  CommContactNotFoundError,
  ContactAlreadyExistsError,
  ContactDndError,
  InvalidContactAddressError,
  InvalidPhoneNumberError,
  NoDndFieldsProvidedError
} from '../communications.errors.js';

const PHONE_REGEX = /^\+?[1-9]\d{6,14}$/;
const SUPPORTED_CHANNELS = ['sms', 'call'];

export class CommunicationsContact {
  static normalizeEmail(email) {
    return (
      String(email || '')
        .trim()
        .toLowerCase() || null
    );
  }

  static normalizePhone(phone) {
    const raw = String(phone || '').trim();
    if (!raw) return null;

    if (raw.startsWith('+')) {
      const digits = raw.slice(1).replace(/\D/g, '');
      return digits ? `+${digits}` : null;
    }

    const digits = raw.replace(/\D/g, '');
    if (!digits) return null;
    if (digits.length === 10) return `+1${digits}`;
    if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
    return `+${digits}`;
  }

  static assertExists(contact) {
    if (!contact) throw new CommContactNotFoundError();
  }

  static assertPhoneValid(phone) {
    if (!phone || !PHONE_REGEX.test(phone)) {
      throw new InvalidPhoneNumberError(phone);
    }
  }

  static assertEmailNotConflicting(existing) {
    if (existing) throw new ContactAlreadyExistsError('A contact with this email already exists');
  }

  static assertPhoneNotConflicting(existing) {
    if (existing) throw new ContactAlreadyExistsError('A contact with this phone number already exists');
  }

  static assertNotDnd(contact, channel) {
    if (!SUPPORTED_CHANNELS.includes(channel)) return;
    if (channel === 'sms' && contact.dndSms) throw new ContactDndError('sms');
  }

  static assertNotDndForCalls(contact) {
    if (contact.dndCalls) throw new ContactDndError('calls');
  }

  static assertHasChannelAddress(contact, channel) {
    if (channel === 'sms' && !contact.phone) throw new InvalidContactAddressError('sms');
    if (channel === 'call' && !contact.phone) throw new InvalidContactAddressError('call');
  }

  static assertDndUpdatesPresent(updates) {
    const hasUpdate = Object.values(updates).some((v) => v !== undefined);
    if (!hasUpdate) throw new NoDndFieldsProvidedError();
  }
}
