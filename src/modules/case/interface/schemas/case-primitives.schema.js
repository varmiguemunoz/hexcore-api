import Joi from 'joi';

export const nullable = (schema) => schema.allow('', null).optional();

export const nullableAlt = (...schemas) =>
  Joi.alternatives()
    .try(...schemas, Joi.valid('', null))
    .optional();

// ── Enums ──────────────────────────────────────────────────────────────────────

export const STATUS_VALUES = [
  'new_case',
  'intake_in_progress',
  'to_be_scheduled',
  'active_in_treatment',
  'treatment_completed',
  'awaiting_settlement_payment',
  'paid_in_full',
  'review_request',
  'closed_archived',
  'intake',
  'treatment',
  'legal',
  'completed',
  'archived'
];

export const NON_ARCHIVED_STATUS_VALUES = STATUS_VALUES.filter((s) => !['archived', 'closed_archived'].includes(s));

export const MAJOR_OR_MINOR_INJURY_VALUES = ['unknown', 'major', 'minor'];

// ── String primitives ─────────────────────────────────────────────────────────

export const nameSchema = Joi.string().min(2).max(255);
export const middleNameSchema = Joi.string().max(255);
export const emailSchema = Joi.string().email().max(255);
export const stringSchema = Joi.string().max(255);

export const phoneSchema = Joi.string()
  .pattern(/^[\d\s\-\(\)\+\.]+$/)
  .min(8)
  .max(20);

export const patientPhoneSchema = Joi.string()
  .pattern(/^[\d\s\-\(\)\+\.]+$/)
  .min(10)
  .max(20);

export const pastDateSchema = Joi.date().max('now');
export const genderSchema = Joi.string().valid('male', 'female', 'others');

export const addressSchema = Joi.string().max(500);
export const citySchema = Joi.string().max(100);
export const stateSchema = Joi.string().max(50);
export const zipCodeSchema = Joi.string().max(20);

export const preferredLanguageSchema = Joi.string().max(100);
export const preferredContactSchema = Joi.string().max(100);
export const maritalStatusSchema = Joi.string().max(50);

export const ssnLast4Schema = Joi.string()
  .pattern(/^\d{4}$/)
  .messages({ 'string.pattern.base': 'last4DigitsOfSSN must be exactly 4 digits' });

export const titleSchema = Joi.string().min(5).max(255);
export const shortTitleSchema = Joi.string().max(255);
export const descriptionSchema = Joi.string().max(2000);
export const shortDescriptionSchema = Joi.string().max(1000);

// ── Case-specific primitives ──────────────────────────────────────────────────

export const incidentTypeSchema = Joi.string().max(100);
export const prioritySchema = Joi.string().valid('low', 'medium', 'high');
export const statusSchema = Joi.string().valid(...STATUS_VALUES);
export const nonArchivedStatusSchema = Joi.string().valid(...NON_ARCHIVED_STATUS_VALUES);

export const treatmentTypeSchema = Joi.string();
export const treatmentProviderSchema = Joi.string();
export const estimatedDurationSchema = Joi.string().max(100);
export const currentPhaseSchema = Joi.string().max(100);
export const attorneyFirmSchema = Joi.string().max(255);
export const attorneyContactSchema = Joi.string().max(255);
export const referralStatusSchema = Joi.string();
export const referralAgreementSchema = Joi.string().valid('yes', 'no', 'pending');
export const referralAttributionSchema = Joi.string();
export const leadSourceSchema = Joi.string();
export const referralSourceSchema = Joi.string();
export const lienTypeSchema = Joi.string().valid('standard', 'lop', 'medpay', 'lien', 'other');
export const lienStatusSchema = Joi.string().valid(
  'pending',
  'active',
  'satisfied',
  'released',
  'disputed',
  'negotiating',
  'withdrawn'
);
export const paymentStatusSchema = Joi.string().valid('pending', 'partial', 'paid', 'overdue');
export const caseTypeSchema = Joi.string().max(100);
export const legalNotesSchema = Joi.string().max(2000);
export const paymentNotesSchema = Joi.string().max(1000);
export const notesSchema = Joi.string().max(2000);

export const positiveNumberSchema = Joi.number().positive();
export const nonNegativeNumberSchema = Joi.number().min(0);
export const positiveIntegerSchema = Joi.number().integer().positive();

export const practiceAreasSchema = Joi.array().items(Joi.string());
export const attachmentItemSchema = Joi.object({
  url: Joi.string().required(),
  fileName: Joi.string().required(),
  fileDisplayName: nullable(Joi.string()),
  category: nullable(Joi.string())
}).unknown(true);
export const attachmentsSchema = Joi.array().items(Joi.alternatives().try(Joi.string(), attachmentItemSchema));
export const treatmentProvidersSchema = Joi.array();
export const typeOfInjurySchema = Joi.array().items(Joi.string().trim().min(1));

export const dateOnlyStringSchema = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);

export const diagnosisSchema = Joi.object({
  date: nullable(dateOnlyStringSchema),
  code: nullable(Joi.string()),
  description: nullable(Joi.string())
}).unknown(false);

export const treatmentProviderItemSchema = Joi.object({
  id: nullable(positiveIntegerSchema),
  treatmentProvider: nullable(Joi.string().min(1).max(255)),
  treatmentProviderId: nullable(positiveIntegerSchema),
  treatmentType: nullable(Joi.string().min(1).max(255)),
  treatmentStartDate: nullable(Joi.date()),
  isStillTreating: nullable(Joi.string().max(50)),
  haveAllRecords: nullable(Joi.string().max(50)),
  receivedBilling: nullable(Joi.string().max(50)),
  totalBill: nullableAlt(Joi.number(), Joi.string()),
  totalBalance: nullableAlt(Joi.number(), Joi.string()),
  attachment: nullableAlt(Joi.array().items(Joi.string()), Joi.string()),
  diagnoses: nullable(Joi.array().items(diagnosisSchema))
});

export const treatmentProvidersDetailedSchema = Joi.array().items(treatmentProviderItemSchema);

export const archiveReasonSchema = Joi.string().valid(
  'settled',
  'dismissed',
  'transferred',
  'completed',
  'other',
  'bulk_archive'
);

export const caseNoteTypeSchema = Joi.string().valid(
  'note',
  'status_change',
  'payment',
  'appointment',
  'call',
  'email',
  'meeting',
  'other'
);
