import Joi from 'joi';

const CANONICAL_ROLE_KEYS = ['owner', 'manager', 'member', 'viewer'];
const LEGACY_ROLE_NAMES = ['admin', 'owner', 'manager', 'member', 'viewer'];

export const settingsValidations = {
  updateOrganizationSettings: Joi.object({
    companyName: Joi.string().optional().min(2).max(255).messages({
      'string.min': 'Company name must be at least 2 characters long',
      'string.max': 'Company name must not exceed 255 characters'
    }),
    legalName: Joi.string().optional().min(2).max(255).messages({
      'string.min': 'Legal name must be at least 2 characters long',
      'string.max': 'Legal name must not exceed 255 characters'
    }),
    email: Joi.string().email().optional().max(255).messages({
      'string.email': 'Please provide a valid email address',
      'string.max': 'Email must not exceed 255 characters'
    }),
    phone: Joi.string()
      .optional()
      .pattern(/^[\d\s\-\(\)\+\.]+$/)
      .min(10)
      .max(20)
      .messages({
        'string.pattern.base': 'Please provide a valid phone number',
        'string.min': 'Phone number must be at least 10 characters long',
        'string.max': 'Phone number must not exceed 20 characters'
      }),
    website: Joi.string().optional().max(255).allow('', null).messages({
      'string.max': 'Website URL must not exceed 255 characters'
    }),
    address: Joi.string().optional().max(255).messages({
      'string.max': 'Address must not exceed 255 characters'
    }),
    city: Joi.string().optional().max(100).messages({
      'string.max': 'City must not exceed 100 characters'
    }),
    state: Joi.string().optional().max(50).messages({
      'string.max': 'State must not exceed 50 characters'
    }),
    zipCode: Joi.string()
      .optional()
      .pattern(/^[\d\-\s]+$/)
      .max(10)
      .messages({
        'string.pattern.base': 'Please provide a valid zip code',
        'string.max': 'Zip code must not exceed 10 characters'
      }),
    taxId: Joi.string().optional().max(50).messages({
      'string.max': 'Tax ID must not exceed 50 characters'
    }),
    businessType: Joi.string()
      .optional()
      .valid('Medical Services', 'Legal Services', 'Healthcare Technology', 'Other')
      .messages({
        'any.only': 'Please select a valid business type'
      }),
    timezone: Joi.string().optional().max(50).messages({
      'string.max': 'Timezone must not exceed 50 characters'
    }),
    currency: Joi.string().optional().valid('USD', 'EUR', 'GBP', 'CAD', 'AUD').messages({
      'any.only': 'Please select a valid currency'
    })
  }),

  createUser: Joi.object({
    id: Joi.string().allow('', null).optional(),
    firstName: Joi.string().required().min(2).max(100).messages({
      'any.required': 'First name is required',
      'string.min': 'First name must be at least 2 characters long',
      'string.max': 'First name must not exceed 100 characters'
    }),
    lastName: Joi.string().required().min(2).max(100).messages({
      'any.required': 'Last name is required',
      'string.min': 'Last name must be at least 2 characters long',
      'string.max': 'Last name must not exceed 100 characters'
    }),
    email: Joi.string().email().required().max(255).messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required',
      'string.max': 'Email must not exceed 255 characters'
    }),
    roleKey: Joi.string()
      .optional()
      .valid(...CANONICAL_ROLE_KEYS)
      .messages({
        'any.only': 'Please select a valid role key'
      }),
    role: Joi.string()
      .optional()
      .valid(...LEGACY_ROLE_NAMES)
      .insensitive()
      .messages({
        'any.only': 'Please select a valid role'
      }),
    // UserStatus enum: pending | active | disabled | locked (inactive/suspended removed)
    status: Joi.string().valid('active', 'pending', 'disabled', 'locked').default('active'),
    phone: Joi.string().allow('', null).optional(),
    department: Joi.any().strip(),
    sendInvite: Joi.boolean().optional().default(true).messages({
      'boolean.base': 'Send invite must be a boolean value'
    })
  }).or('roleKey', 'role'),

  updateUser: Joi.object({
    id: Joi.string().allow('', null).optional(),
    firstName: Joi.string().optional().min(2).max(100).messages({
      'string.min': 'First name must be at least 2 characters long',
      'string.max': 'First name must not exceed 100 characters'
    }),
    lastName: Joi.string().optional().min(2).max(100).messages({
      'string.min': 'Last name must be at least 2 characters long',
      'string.max': 'Last name must not exceed 100 characters'
    }),
    email: Joi.string().email().optional().max(255).messages({
      'string.email': 'Please provide a valid email address',
      'string.max': 'Email must not exceed 255 characters'
    }),
    roleKey: Joi.string()
      .optional()
      .valid(...CANONICAL_ROLE_KEYS)
      .messages({
        'any.only': 'Please select a valid role key'
      }),
    role: Joi.string()
      .optional()
      .valid(...LEGACY_ROLE_NAMES)
      .insensitive()
      .messages({
        'any.only': 'Please select a valid role'
      }),
    // UserStatus enum: pending | active | disabled | locked
    status: Joi.string().valid('active', 'pending', 'disabled', 'locked').optional(),
    phone: Joi.string().allow('', null).optional(),
    department: Joi.any().strip(),
    password: Joi.string().optional().min(8).max(255).messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.max': 'Password must not exceed 255 characters'
    }),
    currentPassword: Joi.when('password', {
      is: Joi.exist(),
      then: Joi.string().required().messages({
        'any.required': 'Current password is required when updating password',
        'string.base': 'Current password must be a string'
      }),
      otherwise: Joi.string().optional()
    }),
    // Accept both the schema field and the legacy frontend alias for compatibility.
    avatarS3Key: Joi.string().optional().max(500).allow('', null).messages({
      'string.max': 'Avatar S3 key must not exceed 500 characters'
    }),
    logo: Joi.string().optional().max(500).allow('', null).messages({
      'string.max': 'Logo path must not exceed 500 characters'
    })
  }),

  updateUserStatus: Joi.object({
    id: Joi.string().min(1).optional(),
    // UserStatus enum: active | disabled | locked (pending excluded — can't re-pend an active user)
    status: Joi.string().required().valid('active', 'disabled', 'locked').messages({
      'any.required': 'Status is required',
      'any.only': 'Please select a valid status'
    }),
    reason: Joi.string().optional().max(500).messages({
      'string.max': 'Reason must not exceed 500 characters'
    })
  }),

  userIdParams: Joi.object({
    id: Joi.number().required()
  })
};
