import Joi from 'joi';

const email = Joi.string().email().lowercase().trim().required();
const password = Joi.string().min(8).max(128).required();

export const authValidations = {
  register: Joi.object({
    email,
    password,
    first_name: Joi.string().min(1).max(100).required(),
    last_name: Joi.string().min(1).max(100).required(),
    phone: Joi.string().optional().allow('', null),
    role: Joi.string().optional().default('Admin'),
    department: Joi.string().optional().allow('', null)
  }),

  login: Joi.object({
    email,
    password,
    deviceId: Joi.string().uuid().optional().allow(null)
  }),

  forgotPassword: Joi.object({ email }),

  resetPassword: Joi.object({
    email,
    newPassword: password,
    confirmPassword: password,
    verificationCode: Joi.string().required()
  }),

  verifyResetToken: Joi.object({
    token: Joi.string().required()
  }),

  acceptInvite: Joi.object({
    token: Joi.string().required(),
    email,
    code: Joi.string().optional(), // deprecated — no longer used server-side; kept for backwards compat
    password,
    confirmPassword: password
  }),

  sendMfaToken: Joi.object({ email }),

  verifyToken: Joi.object({
    email,
    otp: Joi.string().length(6).pattern(/^\d+$/).required().messages({
      'string.length': 'Token must be 6 digits',
      'string.pattern.base': 'Token must be numeric'
    })
  }),

  resendCode: Joi.object({ email }),

  verifyInvite: Joi.object({
    token: Joi.string().required(),
    email
  }),

  companySetup: Joi.object({
    companyName: Joi.string().required(),
    email,
    adminFirstName: Joi.string().min(3).max(100).required(),
    adminLastName: Joi.string().min(3).max(100).required(),
    adminEmail: email,
    password
  }),

  refreshSession: Joi.object({
    refreshToken: Joi.string().required(),
    userId: Joi.number().required(),
    organizationId: Joi.number().required()
  }),

  verifyMfaChallenge: Joi.object({
    tempToken: Joi.string().required(),
    otp: Joi.string().length(6).pattern(/^\d+$/).required().messages({
      'string.length': 'OTP must be 6 digits',
      'string.pattern.base': 'OTP must be numeric'
    }),
    rememberMe: Joi.boolean().optional().default(false),
    deviceId: Joi.string().uuid().optional().allow(null)
  }),

  setupMfaEnrollment: Joi.object({
    tempToken: Joi.string().required()
  }),

  verifyMfaEnrollment: Joi.object({
    tempToken: Joi.string().required(),
    otp: Joi.string().length(6).pattern(/^\d+$/).required().messages({
      'string.length': 'OTP must be 6 digits',
      'string.pattern.base': 'OTP must be numeric'
    })
  })
};
