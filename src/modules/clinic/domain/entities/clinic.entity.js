import { ClinicContactConflictError } from '../clinic.errors.js';

export class Clinic {
  static normalizeEmail(email) {
    return String(email || '')
      .trim()
      .toLowerCase();
  }

  static normalizePhone(phone) {
    return String(phone || '').trim();
  }

  static assertEmailNotConflicting(emailInClinic, emailInPartner) {
    if (emailInClinic) throw new ClinicContactConflictError('Email already exists in a clinic.');
    if (emailInPartner) throw new ClinicContactConflictError('Email already exists in a partner.');
  }

  static assertPhoneNotConflicting(phoneInClinic, phoneInPartner) {
    if (phoneInClinic) throw new ClinicContactConflictError('Phone already exists in a clinic.');
    if (phoneInPartner) throw new ClinicContactConflictError('Phone already exists in a partner.');
  }
}
