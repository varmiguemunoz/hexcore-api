import Joi from 'joi';

const nullable = (schema) => schema.allow('', null).optional();

const nullableAlt = (...schemas) =>
  Joi.alternatives()
    .try(...schemas, Joi.valid('', null))
    .optional();

// ── Status values (used for statusId lookup by code) ─────────────────────────
const LEAD_STATUS_VALUES = [
  'new_lead',
  'attemp_contact',
  'progress_contact',
  'contacted',
  'converted',
  'qualified_ready_convert',
  'disqualified_no_case',
  'disqualified_out_of_scope'
];

// ── Base schemas ──────────────────────────────────────────────────────────────

// Patient
const nameSchema = Joi.string().min(2).max(255);
const middleNameSchema = Joi.string().max(255);
const emailSchema = Joi.string().email().max(255);
const phoneSchema = Joi.string()
  .pattern(/^[\d\s\-\(\)\+\.]+$/)
  .min(10)
  .max(20);
const dateOfBirthSchema = Joi.date().max('now');
const pastDateSchema = Joi.date().max('now');
const genderSchema = Joi.string().valid('male', 'female', 'others');
const addressSchema = Joi.string().max(500);
const citySchema = Joi.string().max(100);
const stateSchema = Joi.string().max(50);
const zipCodeSchema = Joi.string().max(20);
const preferredLanguageSchema = Joi.string();
const preferredContactSchema = Joi.string();
const maritalStatusSchema = Joi.string().max(50);
const ssnLast4Schema = Joi.string()
  .pattern(/^\d{4}$/)
  .messages({ 'string.pattern.base': 'last4DigitsOfSSN must be exactly 4 digits' });
const emergencyContactNameSchema = Joi.string();
const emergencyContactPhoneSchema = Joi.string();
const emergencyContactRelationSchema = Joi.string();

// Lead
const statusSchema = Joi.string().valid(...LEAD_STATUS_VALUES);
const incidentTypeSchema = Joi.string().max(255);
const incidentDescriptionSchema = Joi.string().max(2000);
const shortNotesSchema = Joi.string().max(1000);
const leadNotesSchema = Joi.string().max(5000);
const legalStatusSchema = Joi.string();
const prioritySchema = Joi.string().valid('low', 'medium', 'high');
const estimatedValueSchema = Joi.number().min(0);
const positiveIntegerSchema = Joi.number().integer().positive();

// Conversion
const caseTypeSchema = Joi.string().max(100);

// Quick referral
const quickReferralTypeSchema = Joi.string().valid('Law Firm', 'Medical Clinic');
const specialtySchema = Joi.string().max(500);
const nameQRSchema = Joi.string().min(2).max(255);

// ── Patient fields shared across create / update ──────────────────────────────
const patientFields = {
  firstName: nullable(nameSchema),
  middleName: nullable(middleNameSchema),
  lastName: nullable(nameSchema),
  email: nullable(emailSchema),
  phone: nullable(phoneSchema),
  dateOfBirth: nullable(dateOfBirthSchema),
  gender: nullable(genderSchema),
  address: nullable(addressSchema),
  city: nullable(citySchema),
  state: nullable(stateSchema),
  zipCode: nullable(zipCodeSchema),
  preferredLanguage: nullable(preferredLanguageSchema),
  preferredContact: nullable(preferredContactSchema),
  maritalStatus: nullable(maritalStatusSchema),
  last4DigitsOfSSN: nullable(ssnLast4Schema),
  emergencyContactName: nullable(emergencyContactNameSchema),
  emergencyContactPhone: nullable(emergencyContactPhoneSchema),
  emergencyContactRelation: nullable(emergencyContactRelationSchema)
};

const leadCoreFields = {
  incidentType: nullable(incidentTypeSchema),
  incidentDate: nullable(pastDateSchema),
  incidentDescription: nullable(incidentDescriptionSchema),
  legalStatus: nullable(legalStatusSchema),
  assignedTo: nullable(positiveIntegerSchema),
  sourceId: nullable(positiveIntegerSchema),
  marketingChannelId: nullable(positiveIntegerSchema),
  referralPartnerId: nullable(positiveIntegerSchema),
  referralContactId: nullable(positiveIntegerSchema),
  attorneyPartnerId: nullable(positiveIntegerSchema),
  status: nullable(statusSchema),
  priority: nullable(prioritySchema),
  estimatedValue: nullable(estimatedValueSchema),
  notes: nullable(leadNotesSchema)
};

export const leadValidations = {
  leadIdParams: Joi.object({
    id: positiveIntegerSchema.required()
  }),

  // ── CREATE ─────────────────────────────────────────────────────────────────
  createLead: Joi.object().keys({
    ...patientFields,
    ...leadCoreFields
  }),

  // ── UPDATE ─────────────────────────────────────────────────────────────────
  updateLead: Joi.object().keys({
    ...patientFields,
    ...leadCoreFields,
    id: nullableAlt(positiveIntegerSchema, Joi.string()),
    leadId: nullable(positiveIntegerSchema),
    organizationId: nullable(positiveIntegerSchema),
    updatedBy: nullable(positiveIntegerSchema)
  }),

  // ── UPDATE PATIENT section only ────────────────────────────────────────────
  updateLeadPatient: Joi.object()
    .keys({ ...patientFields })
    .min(1),

  // ── UPDATE INTAKE section only ─────────────────────────────────────────────
  updateLeadIntake: Joi.object()
    .keys({
      incidentType: nullable(incidentTypeSchema),
      incidentDate: nullable(pastDateSchema),
      incidentDescription: nullable(incidentDescriptionSchema),
      legalStatus: nullable(legalStatusSchema),
      status: nullable(statusSchema),
      assignedTo: nullable(positiveIntegerSchema),
      sourceId: nullable(positiveIntegerSchema),
      marketingChannelId: nullable(positiveIntegerSchema),
      referralPartnerId: nullable(positiveIntegerSchema),
      referralContactId: nullable(positiveIntegerSchema),
      attorneyPartnerId: nullable(positiveIntegerSchema),
      priority: nullable(prioritySchema),
      estimatedValue: nullable(estimatedValueSchema),
      notes: nullable(leadNotesSchema)
    })
    .min(1),

  // ── UPDATE STATUS only ─────────────────────────────────────────────────────
  updateLeadStatus: Joi.object().keys({
    status: nullable(statusSchema),
    notes: nullable(shortNotesSchema)
  }),

  // ── CONVERT to case ────────────────────────────────────────────────────────
  convertLeadToCase: Joi.object().keys({
    caseType: nullable(caseTypeSchema),
    incidentDate: nullable(pastDateSchema),
    incidentDescription: nullable(incidentDescriptionSchema),
    priority: Joi.string().valid('low', 'medium', 'high').optional()
  }),

  // ── QUICK REFERRAL SOURCE ──────────────────────────────────────────────────
  createQuickReferralSource: Joi.object().keys({
    contactName: nullable(nameQRSchema),
    type: nullable(quickReferralTypeSchema),
    companyName: nullable(nameQRSchema),
    phone: nullable(phoneSchema),
    email: nullable(emailSchema),
    specialty: nullable(specialtySchema)
  })
};
