import Joi from 'joi';

const nullable = (schema) => schema.allow(null).optional();

const BODY_PARTS = [
  'cervical',
  'thoracic',
  'lumbar',
  'shoulder_left',
  'shoulder_right',
  'elbow_left',
  'elbow_right',
  'wrist_left',
  'wrist_right',
  'hip_left',
  'hip_right',
  'knee_left',
  'knee_right',
  'ankle_left',
  'ankle_right',
  'head',
  'ribs',
  'other'
];

const TEMPLATE_KEYS = ['initial_visit', 'follow_up', 'discharge'];

const soapSectionSchema = nullable(Joi.object().unknown(true));

const sharedSoapFields = {
  accidentDate: nullable(Joi.date()),
  painScale: nullable(Joi.number().integer().min(1).max(10)),
  bodyParts: nullable(Joi.array().items(Joi.string().valid(...BODY_PARTS))),
  subjective: soapSectionSchema,
  objective: soapSectionSchema,
  assessment: soapSectionSchema,
  plan: soapSectionSchema
};

export const soapValidations = {
  soapNoteParams: Joi.object({
    id: Joi.number().integer().positive().required(),
    noteId: Joi.number().integer().positive().required()
  }),

  caseIdParams: Joi.object({
    id: Joi.number().integer().positive().required()
  }),

  createSoapNote: Joi.object({
    templateKey: Joi.string()
      .valid(...TEMPLATE_KEYS)
      .required(),
    ...sharedSoapFields
  }),

  updateSoapNote: Joi.object({ ...sharedSoapFields }).min(1),

  finalizeSoapNote: Joi.object({}),

  amendSoapNote: Joi.object({
    reason: Joi.string().max(1000).required()
  }),

  listSoapNotes: Joi.object({
    patientId: nullable(Joi.number().integer().positive()),
    fromDate: nullable(Joi.date().iso()),
    toDate: nullable(Joi.date().iso()),
    status: nullable(Joi.string().valid('draft', 'finalized', 'amended')),
    page: nullable(Joi.number().integer().positive()),
    limit: nullable(Joi.number().integer().positive().max(100))
  })
};
