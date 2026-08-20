import {
  ActiveLeadDuplicateError,
  LeadStatusNotFoundError,
  LeadNotFoundError,
  LeadAlreadyConvertedError
} from './lead.errors.js';
import { normalizeLeadAliases } from './lead.normalizer.js';
import { PATIENT_FIELDS, LEAD_FIELDS, CONTACT_FIELDS } from './lead.fields.js';

export class LeadEntity {
  constructor(props = {}) {
    this.id = props.id;
    this.organizationId = props.organizationId;
    this.patientId = props.patientId;

    this.firstName = props.firstName;
    this.middleName = props.middleName;
    this.lastName = props.lastName;
    this.email = props.email;
    this.phone = props.phone;
    this.dateOfBirth = props.dateOfBirth;
    this.gender = props.gender;
    this.address = props.address;
    this.city = props.city;
    this.state = props.state;
    this.zipCode = props.zipCode;
    this.preferredLanguage = props.preferredLanguage;
    this.preferredContact = props.preferredContact;
    this.maritalStatus = props.maritalStatus;
    this.last4DigitsOfSSN = props.last4DigitsOfSSN;
    this.emergencyContactName = props.emergencyContactName;
    this.emergencyContactPhone = props.emergencyContactPhone;
    this.emergencyContactRelation = props.emergencyContactRelation;

    this.incidentDescription = props.incidentDescription;
    this.caseType = props.caseType;
    this.dateOfIncident = props.dateOfIncident;
    this.legalRepresentationStatus = props.legalRepresentationStatus;
    this.assignedIntakeCoordinatorId = props.assignedIntakeCoordinatorId;
    this.referralPartnerId = props.referralPartnerId;
    this.sourceId = props.sourceId;
    this.marketingChannelId = props.marketingChannelId;
    this.attorneyPartnerId = props.attorneyPartnerId;
    this.priority = props.priority;
    this.estimatedValue = props.estimatedValue;
    this.notes = props.notes;
    this.createdBy = props.createdBy;
  }

  static fromInput(rawFields) {
    const normalized = normalizeLeadAliases(rawFields);
    if (normalized.email) normalized.email = LeadEntity.normalizeEmail(normalized.email);
    return new LeadEntity(normalized);
  }

  toPatientData() {
    const data = {};
    PATIENT_FIELDS.forEach((f) => {
      if (this[f] != null) data[f] = this[f];
    });
    return data;
  }

  toLeadData() {
    const data = {};
    LEAD_FIELDS.forEach((f) => {
      if (this[f] != null) data[f] = this[f];
    });
    return data;
  }

  toContactData() {
    const data = {};
    CONTACT_FIELDS.forEach((f) => {
      if (this[f] != null) data[f] = this[f];
    });
    return data;
  }

  static normalizeEmail(email) {
    return String(email || '')
      .trim()
      .toLowerCase();
  }

  static assertNotConverted(statusCode) {
    if (statusCode === 'converted') throw new LeadAlreadyConvertedError();
  }

  static assertNoDuplicate(existingLead) {
    if (existingLead) throw new ActiveLeadDuplicateError();
  }

  static assertDefaultStatusExists(status) {
    if (!status) throw new LeadStatusNotFoundError();
  }

  static assertExists(lead) {
    if (!lead) throw new LeadNotFoundError();
  }

  buildCreationDescription(patient) {
    return `Lead created for patient ${patient.firstName ?? ''} ${patient.lastName ?? ''}`.trim();
  }
}
