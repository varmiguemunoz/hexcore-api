import Joi from 'joi';

const phone = Joi.string()
  .pattern(/^[\d\s\-\(\)\+\.]+$/)
  .min(10)
  .max(20);

const tags = Joi.alternatives().try(Joi.object(), Joi.array()).optional();
const contactType = Joi.string().valid('personal', 'business', 'clinic', 'partner');
const createdFrom = Joi.string().valid('lead', 'clinic', 'partner', 'manual', 'import');

export const contactValidations = {
  createPersonalContact: Joi.object().keys({
    firstName: Joi.string().required().min(2).max(100).messages({ 'any.required': 'firstName is required' }),
    lastName: Joi.string().required().min(2).max(100).messages({ 'any.required': 'lastName is required' }),
    email: Joi.string().email().required().max(255).messages({ 'any.required': 'email is required' }),
    phone: phone.required().messages({
      'any.required': 'phone is required',
      'string.pattern.base': 'Please provide a valid phone number'
    }),
    dateOfBirth: Joi.date().optional().max('now'),
    address: Joi.string().optional().max(255),
    city: Joi.string().optional().max(100),
    state: Joi.string().optional().max(50),
    zipCode: Joi.string().optional().max(20),
    createdFrom: createdFrom.optional().default('manual'),
    sourceId: Joi.number().integer().positive().optional(),
    lastActivity: Joi.date().optional(),
    notes: Joi.string().optional().max(2000),
    tags
  }),

  createBusinessContact: Joi.object().keys({
    companyName: Joi.string().required().min(2).max(255).messages({ 'any.required': 'companyName is required' }),
    companyType: Joi.string()
      .optional()
      .valid('Law Firm', 'Medical Clinic', 'Doctor', 'Attorney', 'Insurance', 'Business', 'Other'),
    contactPersonName: Joi.string().optional().max(255),
    contactPersonTitle: Joi.string().optional().max(100),
    email: Joi.string().email().required().max(255).messages({ 'any.required': 'email is required' }),
    phone: phone.optional(),
    address: Joi.string().optional().max(255),
    city: Joi.string().optional().max(100),
    state: Joi.string().optional().max(50),
    zipCode: Joi.string().optional().max(20),
    website: Joi.string().uri().optional().max(255),
    specialties: Joi.string().optional().max(500),
    practiceAreas: Joi.string().optional().max(500),
    createdFrom: createdFrom.optional().default('manual'),
    sourceId: Joi.number().integer().positive().optional(),
    lastActivity: Joi.date().optional(),
    notes: Joi.string().optional().max(2000),
    tags
  }),

  updateContact: Joi.object()
    .keys({
      type: contactType.optional(),
      firstName: Joi.string().optional().min(2).max(100),
      lastName: Joi.string().optional().min(2).max(100),
      companyName: Joi.string().optional().min(2).max(255),
      companyType: Joi.string()
        .optional()
        .valid('Law Firm', 'Medical Clinic', 'Doctor', 'Attorney', 'Insurance', 'Business', 'Other'),
      contactPersonName: Joi.string().optional().max(255),
      contactPersonTitle: Joi.string().optional().max(100),
      email: Joi.string().email().optional().max(255),
      phone: phone.optional(),
      dateOfBirth: Joi.date().optional().max('now'),
      address: Joi.string().optional().max(255),
      city: Joi.string().optional().max(100),
      state: Joi.string().optional().max(50),
      zipCode: Joi.string().optional().max(20),
      website: Joi.string().uri().optional().max(255),
      specialties: Joi.string().optional().max(500),
      practiceAreas: Joi.string().optional().max(500),
      createdFrom: createdFrom.optional(),
      sourceId: Joi.number().integer().positive().allow(null).optional(),
      lastActivity: Joi.date().allow(null).optional(),
      notes: Joi.string().optional().max(2000),
      tags,
      active: Joi.boolean().optional()
    })
    .min(1),

  addContactInteraction: Joi.object().keys({
    action: Joi.string()
      .required()
      .valid('call', 'email', 'meeting', 'note', 'referral', 'follow_up', 'other')
      .messages({ 'any.required': 'action is required' }),
    description: Joi.string().required().min(5).max(500).messages({ 'any.required': 'description is required' }),
    occurredAt: Joi.date().optional().max('now'),
    metadata: Joi.object().optional()
  })
};
