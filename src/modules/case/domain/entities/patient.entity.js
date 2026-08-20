export class Patient {
  static normalizeName(fields) {
    const normalized = { ...fields };
    const hasFirstName = typeof normalized.firstName === 'string' && normalized.firstName.trim() !== '';
    const hasLastName = typeof normalized.lastName === 'string' && normalized.lastName.trim() !== '';

    if ((!hasFirstName || !hasLastName) && typeof normalized.patientName === 'string') {
      const [firstName = '', ...rest] = normalized.patientName.trim().split(/\s+/);
      const lastName = rest.join(' ').trim();
      if (!hasFirstName && firstName) normalized.firstName = firstName;
      if (!hasLastName && lastName) normalized.lastName = lastName;
    }

    return normalized;
  }

  static normalizeContactInfo(fields) {
    const normalized = { ...fields };
    if (!normalized.email && normalized.patientEmail) normalized.email = normalized.patientEmail;
    if (!normalized.phone && normalized.patientPhone) normalized.phone = normalized.patientPhone;
    if (!normalized.dateOfBirth && normalized.patientDOB) normalized.dateOfBirth = normalized.patientDOB;
    return normalized;
  }

  static normalizeEmail(email) {
    return String(email || '')
      .trim()
      .toLowerCase();
  }

  static normalizePhone(phone) {
    return String(phone || '').trim();
  }
}
