import Joi from 'joi';

const email = Joi.string().email().lowercase().trim().required();
const otp = Joi.string()
  .pattern(/^\d{4,6}$/)
  .required();

export const userValidations = {
  sendMagicLink: Joi.object({ email }),

  verifyMagicLink: Joi.object({
    email,
    otp,
    organizationId: Joi.number().integer().positive().optional()
  }),

  selectOrganization: Joi.object({
    organizationId: Joi.number().integer().positive().required()
  }),

  setUpProfileImg: Joi.object({
    profileImg: Joi.any().required()
  })
};
