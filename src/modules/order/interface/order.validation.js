import Joi from 'joi';

const optStr = Joi.string().allow('', null).optional();

export const ORDER_STATUSES = ['pending', 'approved', 'in_progress', 'completed', 'cancelled'];
export const ORDER_TYPES = ['mri', 'pt', 'ct_scan', 'xray', 'ultrasound', 'emg', 'chiropractic', 'other'];
export const CASE_TYPES = ['lop_attorney_lien', 'pip_med_day', 'health_insurance', 'self_pay'];

const patientFields = {
  firstName: Joi.string().min(1).max(100).required(),
  lastName: Joi.string().min(1).max(100).required(),
  email: Joi.string().email().max(255).required(),
  phone: Joi.string().min(1).max(20).required(),
  dateOfBirth: Joi.date().optional().allow(null),
  gender: Joi.string().valid('male', 'female', 'others').optional().allow(null),
  address: optStr.max(500),
  city: optStr.max(100),
  state: optStr.max(10),
  zipCode: optStr.max(20)
};

const caseFields = {
  dateOfInjury: Joi.date().optional().allow(null),
  mechanismOfInjury: Joi.string().valid('mva', 'slip_fall', 'work_injury', 'sports_injury', 'assault', 'other').optional().allow(null),
  caseType: Joi.string().valid(...CASE_TYPES).optional().allow(null),
  attorneyPartnerId: Joi.number().integer().positive().optional().allow(null),
  attorneyFirm: optStr.max(255),
  attorneyName: optStr.max(255),
  claimNumber: optStr.max(100),
  attorneyPhone: optStr.max(20),
  attorneyEmail: Joi.string().email().max(255).optional().allow('', null)
};

const referringFields = {
  referringProviderName: optStr.max(255),
  referringClinicName: optStr.max(255),
  referringNPI: optStr.max(50),
  referringLicense: optStr.max(50),
  referringClinicId: Joi.number().integer().positive().optional().allow(null),
  referringDoctorName: optStr.max(255)
};

export const orderValidations = {
  orderIdParams: Joi.object({
    id: Joi.number().integer().positive().required()
  }),

  createOrder: Joi.object({
    orderType: Joi.string().valid(...ORDER_TYPES).required(),
    ...patientFields,
    ...caseFields,
    ...referringFields
  }),

  updateOrder: Joi.object({
    orderType: Joi.string().valid(...ORDER_TYPES).optional(),
    firstName: Joi.string().min(1).max(100).optional(),
    lastName: Joi.string().min(1).max(100).optional(),
    email: Joi.string().email().max(255).optional(),
    phone: Joi.string().min(1).max(20).optional(),
    dateOfBirth: Joi.date().optional().allow(null),
    gender: Joi.string().valid('male', 'female', 'others').optional().allow(null),
    address: optStr.max(500),
    city: optStr.max(100),
    state: optStr.max(10),
    zipCode: optStr.max(20),
    ...caseFields,
    ...referringFields
  }),

  updateOrderStatus: Joi.object({
    status: Joi.string().valid(...ORDER_STATUSES).required()
  })
};
