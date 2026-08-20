import Joi from 'joi';

export const roleValidations = {
  createRole: Joi.object({
    name: Joi.string().required().max(100),
    description: Joi.string().optional().max(500).allow('', null),
    isDefault: Joi.number().optional().valid(0, 1)
    // `isPortalAdmin` removed — not in Role schema
  }),

  updateRole: Joi.object({
    name: Joi.string().optional().max(100),
    description: Joi.string().optional().max(500).allow('', null),
    isDefault: Joi.number().optional().valid(0, 1)
    // `isPortalAdmin` removed — not in Role schema
  }),

  assignRoleToUser: Joi.object({
    roleId: Joi.number().required().messages({
      'number.base': 'roleId must be a number',
      'any.required': 'roleId is required'
    }),
    userId: Joi.number().required().messages({
      'number.base': 'userId must be a number',
      'any.required': 'userId is required'
    })
  }),

  roleIdParams: Joi.object({
    roleId: Joi.number().required()
  })
};
