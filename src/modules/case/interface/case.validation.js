import Joi from 'joi';
import { createCaseSchema } from './schemas/create-case.schema.js';
import {
  updateCaseSchema,
  updateCasePatientSchema,
  updateCaseDetailsSchema,
  updateCaseTreatmentSchema,
  updateCaseStatusSchema,
  archiveCaseSchema,
  restoreCaseSchema,
  addCaseNoteSchema,
  updateCaseFinancialSchema
} from './schemas/update-case.schema.js';
import { positiveIntegerSchema, positiveNumberSchema, nullable } from './schemas/case-primitives.schema.js';

const lienNegotiationStatusValues = ['pending', 'approved'];

export const caseValidations = {
  caseIdParams: Joi.object({
    id: positiveIntegerSchema.required()
  }),

  logCaseFileAccessParams: Joi.object({
    id: positiveIntegerSchema.required(),
    fileId: positiveIntegerSchema.required()
  }),

  logCaseFileAccessBody: Joi.object({
    action: Joi.string().valid('view', 'download', 'delete').required()
  }),

  lienNegotiationParams: Joi.object({
    id: positiveIntegerSchema.required(),
    negotiationId: positiveIntegerSchema.required()
  }),

  listLienNegotiationsQuery: Joi.object({
    status: nullable(Joi.string().valid(...lienNegotiationStatusValues)),
    page: positiveIntegerSchema.allow(null).optional(),
    limit: positiveIntegerSchema.max(100).allow(null).optional()
  }),

  createLienNegotiation: Joi.object({
    originalAmount: positiveNumberSchema.required(),
    proposedAmount: positiveNumberSchema.allow(null).optional(),
    notes: nullable(Joi.string().max(2000))
  }),

  updateLienNegotiation: Joi.object({
    originalAmount: positiveNumberSchema,
    proposedAmount: positiveNumberSchema.allow(null).optional(),
    notes: nullable(Joi.string().max(2000))
  }).min(1),

  approveLienNegotiation: Joi.object({
    finalAmount: positiveNumberSchema.required()
  }),

  createCase: createCaseSchema,
  updateCase: updateCaseSchema,
  updateCasePatient: updateCasePatientSchema,
  updateCaseDetails: updateCaseDetailsSchema,
  updateCaseTreatment: updateCaseTreatmentSchema,
  updateCaseStatus: updateCaseStatusSchema,
  archiveCase: archiveCaseSchema,
  restoreCase: restoreCaseSchema,
  addCaseNote: addCaseNoteSchema,
  updateCaseFinancial: updateCaseFinancialSchema
};
