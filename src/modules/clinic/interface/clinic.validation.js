import Joi from 'joi';

const optStrLoose = Joi.string().allow('', null).optional();
const medicalPracticeAreaIds = Joi.array().items(Joi.number().integer().positive()).optional().default([]);
const clinicStatus = Joi.string().valid('active', 'inactive').optional();
const clinicLocationType = Joi.string().valid('owned', 'affiliated', 'owned-clinic', 'affiliated-clinic');
const businessHours = Joi.alternatives().try(Joi.object(), Joi.string().max(500)).optional().allow('', null);

export const clinicValidations = {
  clinicIdParams: Joi.object({
    id: Joi.number().integer().positive().required()
  }),

  createClinic: Joi.object({
    providerName: optStrLoose.max(255),
    hours: businessHours,
    phone: optStrLoose.max(20),
    email: Joi.string().email().max(255).optional().allow('', null),
    note: optStrLoose.max(2000),
    locationName: Joi.string().min(2).max(255).required(),
    locationType: clinicLocationType.required(),
    address1: Joi.string().min(2).max(255).required(),
    address2: optStrLoose.max(255),
    city: optStrLoose.max(100),
    state: Joi.string().min(2).max(50).required(),
    zip: optStrLoose.max(20),
    country: Joi.string().length(2).optional().default('US'),
    medicalPracticeAreaIds,
    status: clinicStatus.default('active')
  }),

  updateClinic: Joi.object({
    providerName: optStrLoose.min(2).max(255),
    hours: businessHours,
    phone: optStrLoose.max(20),
    email: Joi.string().email().max(255).optional().allow('', null),
    note: optStrLoose.max(2000),
    locationName: optStrLoose.min(2).max(255),
    locationType: clinicLocationType,
    address1: optStrLoose.min(2).max(255),
    address2: optStrLoose.max(255),
    city: optStrLoose.max(100),
    state: optStrLoose.min(2).max(50),
    zip: optStrLoose.max(20),
    country: Joi.string().length(2).optional().allow('', null),
    medicalPracticeAreaIds: Joi.array().items(Joi.number().integer().positive()).optional(),
    status: clinicStatus
  }).min(1),

  updateClinicProvider: Joi.object({
    providerName: optStrLoose.min(2).max(255),
    hours: businessHours,
    phone: optStrLoose.max(20),
    email: Joi.string().email().max(255).optional().allow('', null),
    note: optStrLoose.max(2000)
  }).min(1),

  updateClinicLocation: Joi.object({
    locationType: clinicLocationType,
    hours: businessHours,
    address1: optStrLoose.min(2).max(255),
    address2: optStrLoose.max(255),
    city: optStrLoose.max(100),
    state: optStrLoose.min(2).max(50),
    zip: optStrLoose.max(20),
    country: Joi.string().length(2).optional().allow('', null)
  }).min(1),

  updateClinicPracticeAreas: Joi.object({
    medicalPracticeAreaIds: Joi.array().items(Joi.number().integer().positive()).required()
  })
};
