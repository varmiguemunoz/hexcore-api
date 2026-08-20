const FIELD_NORMALIZERS = {
  firstName: (v) => String(v).trim(),
  lastName: (v) => String(v).trim(),
  email: (v) => String(v).trim().toLowerCase(),
  phone: (v) => String(v).trim(),
  dateOfBirth: (v) => (v ? new Date(v) : null),
  gender: (v) => v ?? null,
  address: (v) => v ?? null,
  city: (v) => v ?? null,
  state: (v) => v ?? null,
  zipCode: (v) => v ?? null,
  dateOfInjury: (v) => (v ? new Date(v) : null),
  mechanismOfInjury: (v) => v ?? null,
  caseType: (v) => v ?? null,
  attorneyPartnerId: (v) => (v ? parseInt(v, 10) : null),
  attorneyFirm: (v) => v ?? null,
  attorneyName: (v) => v ?? null,
  claimNumber: (v) => v ?? null,
  attorneyPhone: (v) => v ?? null,
  attorneyEmail: (v) => v ?? null,
  referringProviderName: (v) => v ?? null,
  referringClinicName: (v) => v ?? null,
  referringNPI: (v) => v ?? null,
  referringLicense: (v) => v ?? null,
  referringClinicId: (v) => (v ? parseInt(v, 10) : null),
  referringDoctorName: (v) => v ?? null,
  orderType: (v) => v
};

export class OrderEntity {
  static buildCreatePayload({ organizationId, createdBy, orderType, ...fields }) {
    const normalized = {};
    for (const [key, normalizer] of Object.entries(FIELD_NORMALIZERS)) {
      if (key in fields) normalized[key] = normalizer(fields[key]);
    }
    return {
      organizationId,
      status: 'pending',
      orderType,
      createdBy: createdBy ?? null,
      ...normalized
    };
  }

  static buildUpdatePayload(fields) {
    const payload = {};
    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined) continue;
      const normalizer = FIELD_NORMALIZERS[key];
      if (normalizer) payload[key] = normalizer(value);
    }
    return payload;
  }

  constructor(data) {
    this.id = data.id;
    this.organizationId = data.organizationId;
    this.status = data.status;
    this.orderType = data.orderType;

    // Patient
    this.firstName = data.firstName;
    this.lastName = data.lastName;
    this.email = data.email;
    this.phone = data.phone;
    this.dateOfBirth = data.dateOfBirth;
    this.gender = data.gender;
    this.address = data.address;
    this.city = data.city;
    this.state = data.state;
    this.zipCode = data.zipCode;

    // Case info
    this.dateOfInjury = data.dateOfInjury;
    this.mechanismOfInjury = data.mechanismOfInjury;
    this.caseType = data.caseType;

    // Attorney
    this.attorneyPartnerId = data.attorneyPartnerId;
    this.attorneyFirm = data.attorneyFirm;
    this.attorneyName = data.attorneyName;
    this.claimNumber = data.claimNumber;
    this.attorneyPhone = data.attorneyPhone;
    this.attorneyEmail = data.attorneyEmail;

    // Referring provider
    this.referringProviderName = data.referringProviderName;
    this.referringClinicName = data.referringClinicName;
    this.referringNPI = data.referringNPI;
    this.referringLicense = data.referringLicense;

    // Referring clinic
    this.referringClinicId = data.referringClinicId;
    this.referringDoctorName = data.referringDoctorName;

    // Relations
    this.attorneyPartner = data.attorneyPartner ?? null;
    this.referringClinic = data.referringClinic ?? null;

    // Audit
    this.createdBy = data.createdBy;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
    this.deletedAt = data.deletedAt;
  }

  toApiResponse() {
    return {
      id: this.id,
      organizationId: this.organizationId,
      status: this.status,
      orderType: this.orderType,

      patientDetails: {
        firstName: this.firstName,
        lastName: this.lastName,
        email: this.email,
        phone: this.phone,
        dateOfBirth: this.dateOfBirth,
        gender: this.gender,
        address: this.address,
        city: this.city,
        state: this.state,
        zipCode: this.zipCode
      },

      caseType: this.caseType,
      dateOfInjury: this.dateOfInjury,
      mechanismOfInjury: this.mechanismOfInjury,

      attorneyPartnerId: this.attorneyPartnerId,
      attorneyPartner: this.attorneyPartner
        ? { id: this.attorneyPartner.id, organizationName: this.attorneyPartner.organizationName }
        : null,
      attorneyFirm: this.attorneyFirm,
      attorneyName: this.attorneyName,
      claimNumber: this.claimNumber,
      attorneyPhone: this.attorneyPhone,
      attorneyEmail: this.attorneyEmail,

      referringProviderName: this.referringProviderName,
      referringClinicName: this.referringClinicName,
      referringNPI: this.referringNPI,
      referringLicense: this.referringLicense,

      referringClinicId: this.referringClinicId,
      referringClinic: this.referringClinic
        ? { id: this.referringClinic.id, locationName: this.referringClinic.locationName }
        : null,
      referringDoctorName: this.referringDoctorName,

      createdBy: this.createdBy,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}
