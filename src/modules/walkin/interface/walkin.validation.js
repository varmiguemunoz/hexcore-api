import Joi from 'joi';

const idParam = Joi.object({ id: Joi.number().integer().positive().required() });

const phoneSchema = Joi.string()
  .pattern(/^[\d\s\-()+.]+$/)
  .min(7)
  .max(20);

export const walkinValidations = {
  // ── Public (X-Walkin-Token header) ───────────────────────────────────
  checkIn: Joi.object({
    firstName: Joi.string().min(1).max(100).required(),
    lastName: Joi.string().max(100).allow('', null).optional(),
    phone: phoneSchema.required(),
    reasonForVisit: Joi.string().max(1000).allow('', null).optional()
  }),

  // ── Authenticated ────────────────────────────────────────────────────
  getQueueQuery: Joi.object({
    clinicLocationId: Joi.number().integer().positive().optional(),
    providerId: Joi.number().integer().positive().optional(),
    status: Joi.string().valid('waiting', 'in_service', 'completed', 'cancelled', 'no_show', 'all').optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(200).default(50)
  }),

  idParams: idParam,

  callBody: Joi.object({
    providerId: Joi.number().integer().positive().optional()
  }),

  completeBody: Joi.object({
    resultingAppointmentId: Joi.number().integer().positive().optional()
  }),

  cancelBody: Joi.object({
    reason: Joi.string().max(255).allow('', null).optional()
  }),

  noShowBody: Joi.object({}),

  assignPatientBody: Joi.object({
    patientId: Joi.number().integer().positive().required()
  }),

  createLeadBody: Joi.object({
    patient: Joi.object({
      firstName: Joi.string().min(1).max(100).required(),
      lastName: Joi.string().max(100).allow('', null).optional(),
      email: Joi.string().email().max(255).required(),
      phone: phoneSchema.required(),
      gender: Joi.string().valid('male', 'female', 'others').optional(),
      dateOfBirth: Joi.date().max('now').optional(),
      state: Joi.string().max(50).optional()
    }).required()
  }),

  // ── Admin (devices) ──────────────────────────────────────────────────
  createDeviceBody: Joi.object({
    clinicLocationId: Joi.number().integer().positive().required(),
    label: Joi.string().max(100).allow('', null).optional(),
    role: Joi.string().valid('kiosk', 'staff').optional()
  }),

  listDevicesQuery: Joi.object({
    clinicLocationId: Joi.number().integer().positive().optional()
  })
};
