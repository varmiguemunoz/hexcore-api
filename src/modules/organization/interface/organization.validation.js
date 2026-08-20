import Joi from 'joi';

export const organizationValidations = {
  create: Joi.object({
    name: Joi.string().required().max(500),
    description: Joi.string().optional().max(1000)
  }),

  update: Joi.object({
    name: Joi.string().optional().max(500),
    description: Joi.string().optional().max(1000)
  }),

  deleteParams: Joi.object({
    organizationId: Joi.number().required()
  })
};
