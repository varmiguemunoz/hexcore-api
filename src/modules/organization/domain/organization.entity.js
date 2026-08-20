export class OrganizationEntity {
  constructor(props) {
    this.id = props.id;
    this.companyName = props.companyName;
    this.email = props.email ?? null;
    this.phone = props.phone ?? null;
    this.website = props.website ?? null;
    this.supportEmail = props.supportEmail ?? null;
    this.businessType = props.businessType ?? 'Medical Services';
    this.timezone = props.timezone ?? 'America/New_York';
    this.currency = props.currency ?? 'USD';
    this.ownerId = props.ownerId;
    this.active = props.active ?? true;

    this.legalName = props.legalName ?? null;
    this.address = props.address ?? null;
    this.city = props.city ?? null;
    this.state = props.state ?? null;
    this.zipCode = props.zipCode ?? null;
    this.taxId = props.taxId ?? null;

    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  setActive() {
    this.active = true;
  }

  setInactive() {
    this.active = false;
  }

  updateCreatedAt() {
    this.createdAt = new Date();
  }

  updateUpdatedAt() {
    this.updatedAt = new Date();
  }

  toPublicProfile() {
    return {
      id: this.id,
      companyName: this.companyName,
      email: this.email,
      phone: this.phone,
      website: this.website,
      businessType: this.businessType,
      timezone: this.timezone,
      currency: this.currency,
      ownerId: this.ownerId,
      active: this.active,
      legalName: this.legalName,
      address: this.address,
      city: this.city,
      state: this.state,
      zipCode: this.zipCode,
      taxId: this.taxId
    };
  }
}
