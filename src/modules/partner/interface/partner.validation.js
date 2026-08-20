import Joi from 'joi';

const optStrLoose = Joi.string().allow('', null).optional();

const PARTNER_TYPES = ['law_firm', 'medical_clinic', 'other'];
const RELATIONSHIP_STATUSES = ['prospect', 'active', 'inactive', 'blacklisted'];
const REFERRAL_DIRECTIONS = ['inbound', 'outbound', 'bi_directional'];

const contactSchema = Joi.object({
  firstName: Joi.string().min(1).max(100).required(),
  lastName: Joi.string().min(1).max(100).required(),
  roleId: Joi.number().integer().positive().required(),
  directPhone: optStrLoose.max(20),
  directEmail: Joi.string().email().max(255).optional().allow('', null),
  isPrimary: Joi.boolean().optional()
});

const practiceAreaIdsSchema = Joi.array().items(Joi.number().integer().positive()).optional().allow(null);

export const partnerValidations = {
  partnerIdParams: Joi.object({
    id: Joi.number().integer().positive().required()
  }),

  bulkDeletePartnersBody: Joi.object({
    partnerIds: Joi.array().items(Joi.number().integer().positive().required()).min(1).max(100).unique().required()
  }),

  createPartner: Joi.object({
    partnerType: Joi.string()
      .valid(...PARTNER_TYPES)
      .required(),
    organizationName: Joi.string().min(2).max(255).required(),
    relationshipStatus: Joi.string()
      .valid(...RELATIONSHIP_STATUSES)
      .default('prospect'),
    relationshipOwnerId: Joi.number().integer().positive().required(),
    referralDirection: Joi.string()
      .valid(...REFERRAL_DIRECTIONS)
      .required(),
    mainPhone: Joi.string().min(2).max(20).required(),
    faxNumber: optStrLoose.max(20),
    generalEmail: Joi.string().email().max(255).required(),
    websiteUrl: Joi.string()
      .uri({ scheme: ['http', 'https'] })
      .max(255)
      .optional()
      .allow('', null),
    primaryAddress: optStrLoose.max(2000),
    practiceAreaIds: practiceAreaIdsSchema,
    contacts: Joi.array().items(contactSchema).optional().allow(null),
    onboardingDate: Joi.date().optional().allow(null),
    internalNotes: optStrLoose.max(2000)
  }),

  updatePartnerBody: Joi.object({
    partnerType: Joi.string()
      .valid(...PARTNER_TYPES)
      .optional(),
    organizationName: Joi.string().min(2).max(255).optional(),
    relationshipStatus: Joi.string()
      .valid(...RELATIONSHIP_STATUSES)
      .optional(),
    relationshipOwnerId: Joi.number().integer().positive().optional(),
    referralDirection: Joi.string()
      .valid(...REFERRAL_DIRECTIONS)
      .optional(),
    mainPhone: Joi.string().min(2).max(20).optional(),
    faxNumber: optStrLoose.max(20),
    generalEmail: Joi.string().email().max(255).optional(),
    websiteUrl: Joi.string()
      .uri({ scheme: ['http', 'https'] })
      .max(255)
      .optional()
      .allow('', null),
    primaryAddress: optStrLoose.max(2000),
    practiceAreaIds: practiceAreaIdsSchema,
    contacts: Joi.array().items(contactSchema).optional().allow(null),
    onboardingDate: Joi.date().optional().allow(null),
    internalNotes: optStrLoose.max(2000),
    updatedBy: Joi.number().integer().optional()
  }).min(1),

  updatePartnerOrganization: Joi.object({
    organizationName: Joi.string().min(2).max(255).optional(),
    partnerType: Joi.string()
      .valid(...PARTNER_TYPES)
      .optional(),
    relationshipStatus: Joi.string()
      .valid(...RELATIONSHIP_STATUSES)
      .optional(),
    relationshipOwnerId: Joi.number().integer().positive().optional(),
    referralDirection: Joi.string()
      .valid(...REFERRAL_DIRECTIONS)
      .optional(),
    mainPhone: optStrLoose.min(2).max(20),
    faxNumber: optStrLoose.max(20),
    generalEmail: Joi.string().email().max(255).optional().allow('', null),
    websiteUrl: Joi.string()
      .uri({ scheme: ['http', 'https'] })
      .max(255)
      .optional()
      .allow('', null),
    primaryAddress: optStrLoose.max(2000),
    practiceAreaIds: practiceAreaIdsSchema
  }).min(1),

  updatePartnerContactBody: Joi.object({
    mainPhone: optStrLoose.min(2).max(20),
    faxNumber: optStrLoose.max(20),
    generalEmail: Joi.string().email().max(255).optional().allow('', null),
    websiteUrl: Joi.string()
      .uri({ scheme: ['http', 'https'] })
      .max(255)
      .optional()
      .allow('', null),
    primaryAddress: optStrLoose.max(2000)
  }).min(1),

  updatePartnerProfileBody: Joi.object({
    practiceAreaIds: practiceAreaIdsSchema,
    internalNotes: optStrLoose.max(2000),
    onboardingDate: Joi.date().optional().allow(null)
  }).min(1)
};
