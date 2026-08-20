import Joi from 'joi';
import {
  nullable,
  nullableAlt,
  MAJOR_OR_MINOR_INJURY_VALUES,
  nameSchema,
  middleNameSchema,
  emailSchema,
  phoneSchema,
  patientPhoneSchema,
  pastDateSchema,
  genderSchema,
  addressSchema,
  citySchema,
  stateSchema,
  zipCodeSchema,
  preferredLanguageSchema,
  preferredContactSchema,
  maritalStatusSchema,
  ssnLast4Schema,
  titleSchema,
  shortTitleSchema,
  descriptionSchema,
  shortDescriptionSchema,
  incidentTypeSchema,
  statusSchema,
  nonArchivedStatusSchema,
  prioritySchema,
  positiveIntegerSchema,
  positiveNumberSchema,
  nonNegativeNumberSchema,
  referralAttributionSchema,
  treatmentTypeSchema,
  treatmentProviderSchema,
  estimatedDurationSchema,
  currentPhaseSchema,
  leadSourceSchema,
  referralSourceSchema,
  referralStatusSchema,
  referralAgreementSchema,
  lienTypeSchema,
  lienStatusSchema,
  paymentStatusSchema,
  notesSchema,
  attachmentsSchema,
  treatmentProvidersSchema,
  treatmentProvidersDetailedSchema,
  practiceAreasSchema,
  stringSchema,
  typeOfInjurySchema,
  attorneyFirmSchema,
  attorneyContactSchema,
  caseTypeSchema,
  legalNotesSchema,
  paymentNotesSchema,
  archiveReasonSchema,
  caseNoteTypeSchema
} from './case-primitives.schema.js';

export const updateCaseSchema = Joi.object({
  id: nullable(positiveIntegerSchema),

  preferredLanguage: nullable(preferredLanguageSchema),
  preferredContact: nullable(preferredContactSchema),
  maritalStatus: nullable(maritalStatusSchema),
  last4DigitsOfSSN: nullable(ssnLast4Schema),

  firstName: nullable(nameSchema),
  middleName: nullable(middleNameSchema),
  lastName: nullable(nameSchema),
  email: nullable(emailSchema),
  phone: nullable(patientPhoneSchema),
  dateOfBirth: nullable(pastDateSchema),
  gender: nullable(genderSchema),

  address: nullable(addressSchema),
  practiceAreas: nullable(practiceAreasSchema),
  city: nullable(citySchema),
  state: nullable(stateSchema),
  zipCode: nullable(zipCodeSchema),

  title: nullable(titleSchema),
  description: nullable(descriptionSchema),
  incidentDate: nullable(pastDateSchema),
  incidentType: nullable(incidentTypeSchema),
  status: nullable(statusSchema),
  priority: nullable(prioritySchema),

  treatmentType: nullable(treatmentTypeSchema),
  treatmentProvider: nullable(treatmentProviderSchema),
  treatmentStartDate: nullable(pastDateSchema),
  firstMedicalVisit: nullable(pastDateSchema),
  totalNumberOfVisits: nullable(Joi.number().integer()),
  lastMedicalVisit: nullable(pastDateSchema),
  estimatedDuration: nullable(estimatedDurationSchema),
  currentPhase: nullable(currentPhaseSchema),
  nextAppointment: nullable(pastDateSchema),
  treatmentNotes: nullable(descriptionSchema),

  attorneyFirm: nullable(attorneyFirmSchema),

  emergencyContactName: nullable(shortTitleSchema),
  emergencyContactPhone: nullable(phoneSchema),
  emergencyContactRelation: nullable(preferredContactSchema),

  referralStatus: nullable(referralStatusSchema),
  referralAgreement: nullable(referralAgreementSchema),

  totalBilled: nullableAlt(Joi.string(), Joi.number()),
  amountAgreed: nullableAlt(Joi.string(), Joi.number()),
  amountPaid: nullableAlt(Joi.string(), Joi.number()),
  outstandingBalance: nullableAlt(Joi.string(), Joi.number()),

  lienType: nullable(lienTypeSchema),
  lienStatus: nullable(lienStatusSchema),
  attorneyContact: nullable(attorneyContactSchema),
  caseType: nullable(caseTypeSchema),
  expectedSettlement: nullable(positiveNumberSchema),
  settlementDate: nullable(Joi.date()),
  legalNotes: nullable(legalNotesSchema),

  paymentStatus: nullable(paymentStatusSchema),
  expectedPayment: nullable(positiveNumberSchema),
  paymentReceived: nullable(nonNegativeNumberSchema),
  paymentDate: nullable(pastDateSchema),
  paymentNotes: nullable(paymentNotesSchema),

  assignedTo: nullable(positiveIntegerSchema),
  notes: nullable(notesSchema),
  leadSource: nullable(leadSourceSchema),
  referralSource: nullable(referralSourceSchema),
  referralAttribution: nullable(referralAttributionSchema),
  originalLeadId: nullable(positiveIntegerSchema),
  referralPartnerId: nullable(positiveIntegerSchema),
  referredOutPartnerId: nullable(positiveIntegerSchema),
  lawFirmName: nullable(stringSchema),

  attachments: nullable(attachmentsSchema),
  treatmentProviders: nullable(treatmentProvidersSchema),

  patientName: nullable(nameSchema),
  patientEmail: nullable(emailSchema),
  patientPhone: nullable(patientPhoneSchema),
  patientDOB: nullable(pastDateSchema),

  majorOrMinorInjury: nullable(
    Joi.string()
      .valid(...MAJOR_OR_MINOR_INJURY_VALUES)
      .default('unknown')
  ),
  typeOfInjury: nullable(typeOfInjurySchema),
  referredOut: nullable(Joi.boolean())
});

// ── Section schemas ──────────────────────────────────────────────────────────

export const updateCasePatientSchema = Joi.object({
  firstName: nullable(nameSchema),
  middleName: nullable(middleNameSchema),
  lastName: nullable(nameSchema),
  email: nullable(emailSchema),
  phone: nullable(phoneSchema),
  dateOfBirth: nullable(pastDateSchema),
  gender: nullable(genderSchema),
  address: nullable(addressSchema),
  city: nullable(citySchema),
  state: nullable(stateSchema),
  zipCode: nullable(zipCodeSchema),
  preferredLanguage: nullable(preferredLanguageSchema),
  preferredContact: nullable(preferredContactSchema),
  maritalStatus: nullable(maritalStatusSchema),
  last4DigitsOfSSN: nullable(ssnLast4Schema),
  emergencyContactName: nullable(shortTitleSchema),
  emergencyContactPhone: nullable(phoneSchema),
  emergencyContactRelation: nullable(preferredContactSchema)
});

export const updateCaseDetailsSchema = Joi.object({
  description: nullable(descriptionSchema),
  caseType: nullable(caseTypeSchema),
  incidentType: nullable(incidentTypeSchema),
  incidentDate: nullable(pastDateSchema),
  priority: nullable(prioritySchema),
  majorOrMinorInjury: nullable(Joi.string().valid(...MAJOR_OR_MINOR_INJURY_VALUES)),
  typeOfInjury: nullable(typeOfInjurySchema),
  firstMedicalVisit: nullable(pastDateSchema),
  totalNumberOfVisits: nullable(Joi.number().integer()),
  lastMedicalVisit: nullable(pastDateSchema),
  leadSource: nullable(leadSourceSchema),
  referralSource: nullable(referralSourceSchema),
  referralAttribution: nullable(referralAttributionSchema),
  referralStatus: nullable(referralStatusSchema),
  referralAgreement: nullable(referralAgreementSchema),
  referredOut: nullable(Joi.boolean()),
  referralPartnerId: nullable(positiveIntegerSchema),
  referredOutPartnerId: nullable(positiveIntegerSchema),
  assignedTo: nullable(positiveIntegerSchema),
  lawFirmName: nullable(stringSchema),
  attachments: nullable(attachmentsSchema)
});

export const updateCaseTreatmentSchema = Joi.object({
  treatmentType: nullable(treatmentTypeSchema),
  treatmentProvider: nullable(treatmentProviderSchema),
  treatmentStartDate: nullable(pastDateSchema),
  estimatedDuration: nullable(estimatedDurationSchema),
  currentPhase: nullable(currentPhaseSchema),
  nextAppointment: nullable(pastDateSchema),
  treatmentNotes: nullable(descriptionSchema),
  treatmentProviders: nullable(treatmentProvidersDetailedSchema)
});

export const updateCaseStatusSchema = Joi.object({
  status: nullable(nonArchivedStatusSchema),
  priority: nullable(prioritySchema),
  notes: nullable(shortDescriptionSchema)
});

export const archiveCaseSchema = Joi.object({
  reason: nullable(archiveReasonSchema),
  notes: nullable(shortDescriptionSchema)
});

export const restoreCaseSchema = Joi.object({
  reason: nullable(shortTitleSchema),
  notes: nullable(shortDescriptionSchema)
});

export const addCaseNoteSchema = Joi.object({
  title: nullable(shortTitleSchema),
  description: nullable(Joi.string().min(5).max(2000)),
  type: nullable(caseNoteTypeSchema.default('note'))
});

export const updateCaseFinancialSchema = Joi.object({
  totalBilled: nullable(Joi.number()),
  amountAgreed: nullable(Joi.number()),
  amountPaid: nullable(Joi.number()),
  outstandingBalance: nullable(Joi.number()),
  lienType: nullable(lienTypeSchema),
  lienStatus: nullable(lienStatusSchema),
  expectedSettlement: nullable(nonNegativeNumberSchema),
  settlementDate: nullable(Joi.date()),
  paymentStatus: nullable(paymentStatusSchema),
  expectedPayment: nullable(nonNegativeNumberSchema),
  paymentReceived: nullable(nonNegativeNumberSchema),
  paymentDate: nullable(pastDateSchema),
  paymentNotes: nullable(paymentNotesSchema),
  legalNotes: nullable(legalNotesSchema),
  attorneyContact: nullable(attorneyContactSchema),
  referralStatus: nullable(referralStatusSchema),
  referralAgreement: nullable(referralAgreementSchema)
});
