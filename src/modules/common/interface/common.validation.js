import Joi from 'joi';

const SUMMARY_TYPES = ['leads', 'cases', 'partners', 'clinics', 'locations'];
const FULL_RECORD_TYPES = ['lead', 'case', 'partner', 'clinic', 'location'];

const summaryTypesCsvSchema = Joi.string()
  .trim()
  .custom((value, helpers) => {
    const values = value
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);

    if (values.length === 0) {
      return helpers.error('any.invalid');
    }

    const hasInvalid = values.some((entry) => !SUMMARY_TYPES.includes(entry));
    if (hasInvalid) {
      return helpers.error('any.invalid');
    }

    return [...new Set(values)].join(',');
  }, 'summary types csv')
  .messages({
    'any.invalid': `Types must be comma-separated values from: ${SUMMARY_TYPES.join(', ')}`
  });

export const commonValidations = {
  proxyFile: Joi.object().keys({
    url: Joi.string()
      .uri({ scheme: ['https'] })
      .max(2048)
      .required()
      .messages({
        'any.required': 'URL is required',
        'string.uri': 'URL must be a valid HTTPS URL',
        'string.max': 'URL must not exceed 2048 characters'
      }),
    label: Joi.string().max(512).optional(),
    raw: Joi.string().valid('0', '1').optional()
  }),

  globalSearch: Joi.object()
    .keys({
      include: Joi.string().valid('summary', 'full').optional().default('summary').messages({
        'any.only': 'Include must be one of: summary, full'
      }),
      query: Joi.when('include', {
        is: 'summary',
        then: Joi.string().trim().required().min(2).max(100).messages({
          'any.required': 'Search query is required',
          'string.min': 'Search query must be at least 2 characters long',
          'string.max': 'Search query must not exceed 100 characters'
        }),
        otherwise: Joi.string().trim().optional().allow('', null)
      }),
      types: Joi.when('include', {
        is: 'summary',
        then: summaryTypesCsvSchema.optional(),
        otherwise: Joi.forbidden().messages({
          'any.unknown': 'Types is only allowed when include=summary'
        })
      }),
      limit: Joi.when('include', {
        is: 'summary',
        then: Joi.number().integer().min(1).max(100).optional().default(20).messages({
          'number.base': 'Limit must be a valid number',
          'number.integer': 'Limit must be a whole number',
          'number.min': 'Limit must be at least 1',
          'number.max': 'Limit cannot exceed 100'
        }),
        otherwise: Joi.forbidden().messages({
          'any.unknown': 'Limit is only allowed when include=summary'
        })
      }),
      recordType: Joi.when('include', {
        is: 'full',
        then: Joi.string()
          .required()
          .valid(...FULL_RECORD_TYPES)
          .messages({
            'any.required': 'Record type is required when include=full',
            'any.only': `Record type must be one of: ${FULL_RECORD_TYPES.join(', ')}`
          }),
        otherwise: Joi.forbidden().messages({
          'any.unknown': 'Record type is only allowed when include=full'
        })
      }),
      recordId: Joi.when('include', {
        is: 'full',
        then: Joi.number().integer().positive().required().messages({
          'any.required': 'Record ID is required when include=full',
          'number.base': 'Record ID must be a valid number',
          'number.integer': 'Record ID must be a whole number',
          'number.positive': 'Record ID must be positive'
        }),
        otherwise: Joi.forbidden().messages({
          'any.unknown': 'Record ID is only allowed when include=full'
        })
      })
    })
    .required(),

  fileUpload: Joi.object().keys({
    entityType: Joi.string().required().valid('lead', 'case', 'contact', 'company').messages({
      'any.required': 'Entity type is required',
      'any.only': 'Entity type must be one of: lead, case, contact, company'
    }),
    entityId: Joi.number().integer().positive().required().messages({
      'any.required': 'Entity ID is required',
      'number.base': 'Entity ID must be a valid number',
      'number.integer': 'Entity ID must be a whole number',
      'number.positive': 'Entity ID must be positive'
    }),
    category: Joi.string()
      .optional()
      .valid('document', 'image', 'contract', 'medical', 'legal', 'other')
      .default('document')
      .messages({
        'any.only': 'Category must be one of: document, image, contract, medical, legal, other'
      })
  }),

  validateEmail: Joi.object().keys({
    email: Joi.string().email().required().max(255).messages({
      'any.required': 'Email is required',
      'string.email': 'Please provide a valid email address',
      'string.max': 'Email must not exceed 255 characters'
    }),
    excludeUserId: Joi.number().integer().positive().optional().messages({
      'number.base': 'Exclude user ID must be a valid number',
      'number.integer': 'Exclude user ID must be a whole number',
      'number.positive': 'Exclude user ID must be positive'
    })
  }),

  validatePhone: Joi.object().keys({
    phone: Joi.string()
      .required()
      .pattern(/^[\d\s\-\(\)\+\.]+$/)
      .min(10)
      .max(20)
      .messages({
        'any.required': 'Phone number is required',
        'string.pattern.base': 'Please provide a valid phone number',
        'string.min': 'Phone number must be at least 10 characters long',
        'string.max': 'Phone number must not exceed 20 characters'
      }),
    excludeContactId: Joi.number().integer().positive().optional().messages({
      'number.base': 'Exclude contact ID must be a valid number',
      'number.integer': 'Exclude contact ID must be a whole number',
      'number.positive': 'Exclude contact ID must be positive'
    })
  })
};
