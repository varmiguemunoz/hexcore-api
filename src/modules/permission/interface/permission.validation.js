import Joi from 'joi';

export const permissionValidations = {
  roleIdParams: Joi.object({
    roleId: Joi.number().required()
  }),

  assignPermissions: Joi.object({
    roleId: Joi.number().required(),
    permissionIds: Joi.array().items(Joi.number()).required()
  }),

  revokePermissions: Joi.object({
    roleId: Joi.number().required(),
    permissionIds: Joi.array().items(Joi.number()).required()
  }),

  checkAccess: Joi.object({
    roleId: Joi.number().required().messages({
      'number.base': 'roleId must be a number',
      'any.required': 'roleId is required'
    }),
    userId: Joi.number().optional().allow(null, '').messages({
      'number.base': 'userId must be a number'
    }),
    resource: Joi.string().required().max(50).messages({
      'string.base': 'resource must be a string',
      'any.required': 'resource is required',
      'string.max': 'resource must not exceed 50 characters'
    })
  })
};
