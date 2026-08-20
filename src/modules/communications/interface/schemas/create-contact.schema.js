import Joi from 'joi';

const phone = Joi.string()
  .pattern(/^[\d\s\-\(\)\+\.]+$/)
  .min(10)
  .max(20);

export const createCommContactSchema = Joi.object().keys({
  firstName: Joi.string().required().min(2).max(100),
  lastName: Joi.string().optional().max(100),
  email: Joi.string().email().required().max(255),
  phone: phone.optional(),
  type: Joi.string().valid('individual', 'business', 'personal', 'clinic', 'partner').default('individual'),
  companyName: Joi.string().optional().max(255),
  notes: Joi.string().optional().max(2000),
  tags: Joi.alternatives().try(Joi.object(), Joi.array()).optional()
});
