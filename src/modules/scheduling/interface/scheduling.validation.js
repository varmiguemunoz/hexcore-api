import Joi from 'joi';

const nullable = (schema) => schema.allow('', null).optional();

const nullableAlt = (...schemas) =>
  Joi.alternatives()
    .try(...schemas, Joi.valid('', null))
    .optional();

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const TIME_12H_REGEX = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/;
const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{6})$/;
const DURATION_REGEX = /^\d+\s?(mins?|hours?)$/i;

const APPOINTMENT_STATUS_VALUES = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'];
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

// Base schemas

const positiveIntegerSchema = Joi.number().integer().positive();

const idSchema = positiveIntegerSchema.required();
const nullableIdSchema = nullable(positiveIntegerSchema);

const titleSchema = Joi.string().min(2).max(255);
const nullableTitleSchema = nullable(titleSchema);

const isoDateSchema = Joi.date().iso();
const nullableIsoDateSchema = nullable(isoDateSchema);

const timeSchema = Joi.string().pattern(TIME_REGEX);
const nullableTimeSchema = nullable(timeSchema);

const durationMinutesSchema = Joi.number().integer().min(5).max(480);
const nullableDurationMinutesSchema = nullable(durationMinutesSchema);

const notesSchema = Joi.string().max(2000);
const colorSchema = Joi.string().max(20);

const emailSchema = Joi.string().email().max(255);
const phoneSchema = Joi.string().max(50);

const clinicNameSchema = Joi.string().max(255).trim();
const addressSchema = Joi.string().max(255).trim();
const roleSchema = Joi.string().max(100);
const specialtySchema = Joi.string().max(255);

const calendarColorSchema = Joi.string().pattern(HEX_COLOR_REGEX);
const appointmentStatusSchema = Joi.string().valid(...APPOINTMENT_STATUS_VALUES);

const businessHourSlotSchema = Joi.object({
  from: Joi.string().pattern(TIME_12H_REGEX).required().messages({
    'string.pattern.base': 'from must be in format hh:mm AM/PM'
  }),
  to: Joi.string().pattern(TIME_12H_REGEX).required().messages({
    'string.pattern.base': 'to must be in format hh:mm AM/PM'
  }),
  isOpen: Joi.boolean().required()
});

const businessHoursSchema = Joi.object().pattern(
  Joi.string().valid(...DAYS),
  Joi.array().items(businessHourSlotSchema)
);

const appointmentTypeNameSchema = Joi.string();
const appointmentTypeCodeSchema = Joi.string().min(2).max(20);
const appointmentTypeDurationSchema = Joi.string().pattern(DURATION_REGEX);
const priceSchema = Joi.number().precision(2);

// Validation groups

export const schedulingValidations = {
  idParams: Joi.object().keys({
    id: idSchema
  }),

  createAppointment: Joi.object().keys({
    patientId: idSchema,
    caseId: nullableIdSchema,
    leadId: nullableIdSchema,
    providerId: idSchema,
    clinicLocationId: nullableIdSchema,
    appointmentType: idSchema,
    // `title`, `color`, `durationMinutes`, `internalNotes` removed — not in Appointment schema
    // `date` renamed to `appointmentDate` — Appointment.appointmentDate is the correct field
    appointmentDate: nullableIsoDateSchema,
    startTime: nullableTimeSchema,
    endTime: nullableTimeSchema,
    notes: nullable(notesSchema)
  }),

  updateAppointment: Joi.object().keys({
    patientId: idSchema,
    caseId: nullableIdSchema,
    leadId: nullableIdSchema,
    providerId: nullableIdSchema,
    clinicLocationId: nullableIdSchema,
    appointmentType: nullableIdSchema,
    // `title`, `color`, `durationMinutes`, `internalNotes` removed — not in Appointment schema
    appointmentDate: nullableIsoDateSchema,
    startTime: nullableTimeSchema,
    endTime: nullableTimeSchema,
    notes: nullable(notesSchema)
  }),

  updateAppointmentStatus: Joi.object().keys({
    status: nullable(appointmentStatusSchema)
  }),

  rescheduleAppointment: Joi.object().keys({
    date: isoDateSchema.required(),
    startTime: timeSchema.required(),
    endTime: timeSchema.required(),
    durationMinutes: durationMinutesSchema.required()
  }),

  getCalendar: Joi.object().keys({
    startDate: isoDateSchema.required(),
    endDate: isoDateSchema.required(),
    providerIds: nullableAlt(Joi.array().items(positiveIntegerSchema), Joi.string())
  }),

  checkConflict: Joi.object().keys({
    providerId: idSchema,
    date: isoDateSchema.required(),
    startTime: timeSchema.required(),
    endTime: timeSchema.required(),
    excludeId: positiveIntegerSchema.optional()
  }),

  createClinicLocation: Joi.object().keys({
    name: clinicNameSchema.required(),
    address: nullable(addressSchema),
    phone: nullable(phoneSchema),
    email: nullable(emailSchema),
    active: Joi.boolean().optional().default(true),
    businessHours: businessHoursSchema.optional().default({})
  }),

  updateClinicLocation: Joi.object().keys({
    name: clinicNameSchema.optional(),
    address: addressSchema.optional(),
    phone: nullable(phoneSchema),
    email: nullable(emailSchema),
    businessHours: businessHoursSchema.optional(),
    active: Joi.boolean().optional()
  }),

  createProvider: Joi.object().keys({
    name: clinicNameSchema.required(),
    phone: nullable(phoneSchema),
    email: nullable(emailSchema),
    role: nullable(roleSchema),
    specialty: nullable(specialtySchema),
    clinicLocationId: nullableIdSchema,
    calendarColor: nullable(calendarColorSchema.default('#4ECDC4')),
    active: Joi.boolean().optional().default(true),
    businessHours: businessHoursSchema.optional().default({})
  }),

  updateProvider: Joi.object().keys({
    name: clinicNameSchema.optional(),
    phone: nullable(phoneSchema),
    email: nullable(emailSchema),
    role: nullable(roleSchema),
    specialty: nullable(specialtySchema),
    clinicLocationId: nullableIdSchema,
    calendarColor: calendarColorSchema.optional(),
    active: Joi.boolean().optional(),
    businessHours: businessHoursSchema.optional()
  }),

  createAppointmentType: Joi.object().keys({
    name: nullable(appointmentTypeNameSchema),
    code: appointmentTypeCodeSchema.required(),
    duration: appointmentTypeDurationSchema.optional().default('45 mins'),
    price: nullable(priceSchema),
    color: nullable(calendarColorSchema.default('#4ECDC4')),
    description: nullable(Joi.string()),
    requiresReferral: Joi.boolean().optional().default(false),
    active: Joi.boolean().optional().default(true)
  }),

  updateAppointmentType: Joi.object().keys({
    name: nullable(appointmentTypeNameSchema),
    code: appointmentTypeCodeSchema.optional(),
    duration: appointmentTypeDurationSchema.optional(),
    price: nullable(priceSchema),
    color: nullable(calendarColorSchema),
    description: nullable(Joi.string()),
    requiresReferral: Joi.boolean().optional(),
    active: Joi.boolean().optional()
  })
};
