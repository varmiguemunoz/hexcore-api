import Joi from 'joi';
import { createCommContactSchema } from './schemas/create-contact.schema.js';

const a2pCampaignSchema = Joi.object({
  leadSource: Joi.string().max(255).valid('WEB_FORM', 'PAPER_FORM', 'VERBAL_LOGGED', 'OTHER').required(),
  leadSourceDescription: Joi.string().when('leadSource', {
    is: 'OTHER',
    then: Joi.string().required().min(10).max(255),
    otherwise: Joi.string().optional().allow('')
  }),
  consentConfirmed: Joi.boolean().valid(true).required(),
  useCase: Joi.string()
    .valid(
      '2FA',
      'ACCOUNT_NOTIFICATION',
      'CUSTOMER_CARE',
      'DELIVERY_NOTIFICATION',
      'FRAUD_ALERT',
      'HIGHER_EDUCATION',
      'MARKETING',
      'MIXED',
      'POLLING_VOTING',
      'PUBLIC_SERVICE_ANNOUNCEMENT',
      'SECURITY_ALERT'
    )
    .required(),
  description: Joi.string().required().min(40).max(4096),
  messageFlow: Joi.string().required().min(40).max(2048),
  messageSamples: Joi.array().items(Joi.string().min(20).max(1024)).min(2).max(5).required(),
  hasEmbeddedLinks: Joi.boolean().default(false),
  hasEmbeddedPhone: Joi.boolean().default(false),
  optInKeywords: Joi.array()
    .items(
      Joi.string()
        .max(255)
        .pattern(/^[A-Za-z0-9]+$/)
    )
    .min(1)
    .required(),
  optOutKeywords: Joi.array()
    .items(
      Joi.string()
        .max(255)
        .pattern(/^[A-Za-z0-9]+$/)
    )
    .min(1)
    .required(),
  helpKeywords: Joi.array()
    .items(
      Joi.string()
        .max(255)
        .pattern(/^[A-Za-z0-9]+$/)
    )
    .min(1)
    .required(),
  optInMessage: Joi.string().required().min(20).max(320),
  optOutMessage: Joi.string().required().min(20).max(320),
  helpMessage: Joi.string().required().min(20).max(320),
  privacyPolicyUrl: Joi.string()
    .uri({ scheme: ['https'] })
    .required(),
  termsAndConditionsUrl: Joi.string()
    .uri({ scheme: ['https'] })
    .required()
});

export const commValidations = {
  idParam: Joi.object({ id: Joi.number().integer().positive().required() }),

  getConversations: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    status: Joi.string().valid('open', 'closed', 'archived').optional(),
    assignedToId: Joi.number().integer().positive().optional(),
    unreadOnly: Joi.boolean().optional(),
    tags: Joi.alternatives()
      .try(Joi.array().items(Joi.string().max(50)).max(20), Joi.string().max(1000))
      .optional()
  }),

  getContacts: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    search: Joi.string().optional().max(100),
    type: Joi.string().optional()
  }),

  getMessages: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10)
  }),

  search: Joi.object({
    q: Joi.string().required().min(1).max(200),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20)
  }),

  createContact: createCommContactSchema,

  sendMessage: Joi.object({
    body: Joi.string().optional().allow('').max(1600),
    channel: Joi.string().valid('sms').required(),
    attachments: Joi.array()
      .items(
        Joi.object({
          url: Joi.string().uri().required(),
          filename: Joi.string().required().max(255),
          contentType: Joi.string().required().max(100)
        })
      )
      .max(10)
      .optional()
      .default([])
  }).or('body', 'attachments'),

  addNote: Joi.object({
    body: Joi.string().required().min(1).max(5000)
  }),

  getNotes: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(50)
  }),

  updateNote: Joi.object({
    body: Joi.string().required().min(1).max(5000)
  }),

  noteParams: Joi.object({
    id: Joi.number().integer().positive().required(),
    noteId: Joi.number().integer().positive().required()
  }),

  makeCallToContact: Joi.object({
    contactId: Joi.number().integer().positive().required()
  }),

  makeCallToLead: Joi.object({
    leadId: Joi.number().integer().positive().required()
  }),

  updateDnd: Joi.object({
    dndSms: Joi.boolean().optional(),
    dndEmail: Joi.boolean().optional(),
    dndCalls: Joi.boolean().optional(),
    dndAi: Joi.boolean().optional()
  }).min(1),

  updateConversationStatus: Joi.object({
    status: Joi.string().valid('open', 'closed', 'archived').required()
  }),

  updateConversationTags: Joi.object({
    tags: Joi.array().items(Joi.string().min(1).max(50)).max(20).required()
  }),

  startConversation: Joi.object({
    contactId: Joi.number().integer().positive().required()
  }),

  getAvailablePhoneNumbers: Joi.object({
    areaCode: Joi.string()
      .pattern(/^\d{3}$/)
      .optional(),
    limit: Joi.number().integer().min(1).max(50).default(20)
  }),

  registerA2p: Joi.object({
    profileNeeds: Joi.object({
      hasEin: Joi.boolean().required()
    }).required(),
    business: Joi.object({
      legalName: Joi.string().required().max(100),
      ein: Joi.string().required().max(20),
      type: Joi.string()
        .valid('Co-operative', 'Corporation', 'Limited Liability Corporation', 'Non-profit Corporation', 'Partnership')
        .required(),
      companyType: Joi.string().valid('government', 'non-profit', 'private', 'public').required(),
      industry: Joi.string()
        .valid(
          'AGRICULTURE',
          'AUTOMOTIVE',
          'BANKING',
          'CONSTRUCTION',
          'CONSUMER',
          'EDUCATION',
          'ELECTRONICS',
          'ENERGY',
          'ENGINEERING',
          'FAST_MOVING_CONSUMER_GOODS',
          'FINANCIAL',
          'FINTECH',
          'FOOD_AND_BEVERAGE',
          'GOVERNMENT',
          'HEALTHCARE',
          'HOSPITALITY',
          'INSURANCE',
          'JEWELRY',
          'LEGAL',
          'MANUFACTURING',
          'MEDIA',
          'NOT_FOR_PROFIT',
          'OIL_AND_GAS',
          'ONLINE',
          'PROFESSIONAL_SERVICES',
          'RAW_MATERIALS',
          'REAL_ESTATE',
          'RELIGION',
          'RETAIL',
          'TECHNOLOGY',
          'TELECOMMUNICATIONS',
          'TRANSPORTATION',
          'TRAVEL'
        )
        .required(),
      website: Joi.string().uri().optional().allow(''),
      email: Joi.string().email().required(),
      companySize: Joi.string()
        .valid('1-10', '10-50', '50-100', '100-500', '500-1000', '1000-10000', '10000+')
        .optional(),
      socialMediaUrls: Joi.array().items(Joi.string().uri()).optional()
    }).required(),
    address: Joi.object({
      street: Joi.string().required().max(200),
      city: Joi.string().required().max(100),
      state: Joi.string().required().max(50),
      zipCode: Joi.string().required().max(10),
      country: Joi.string().default('US').max(2)
    }).required(),
    authorizedRep: Joi.object({
      firstName: Joi.string().required().max(50),
      lastName: Joi.string().required().max(50),
      email: Joi.string().email().required(),
      phone: Joi.string().required().max(20),
      title: Joi.string().required().max(100),
      jobPosition: Joi.string().valid('Director', 'GM', 'VP', 'CEO', 'CFO', 'General Counsel', 'Other').required()
    }).required(),
    campaign: a2pCampaignSchema.required(),
    phoneNumber: Joi.object({
      number: Joi.string()
        .required()
        .pattern(/^\+1\d{10}$/)
    }).required(),
    wizardRawData: Joi.object().unknown(true).optional()
  }),

  resubmitA2pCampaign: Joi.object({
    campaign: a2pCampaignSchema.required()
  }),

  registerMockA2p: Joi.object({
    profileNeeds: Joi.object({
      hasEin: Joi.boolean().required()
    }).required(),
    business: Joi.object({
      legalName: Joi.string().required().max(100),
      ein: Joi.string().required().max(20),
      type: Joi.string()
        .valid('Co-operative', 'Corporation', 'Limited Liability Corporation', 'Non-profit Corporation', 'Partnership')
        .required(),
      companyType: Joi.string().valid('government', 'non-profit', 'private', 'public').required(),
      industry: Joi.string()
        .valid(
          'AGRICULTURE',
          'AUTOMOTIVE',
          'BANKING',
          'CONSTRUCTION',
          'CONSUMER',
          'EDUCATION',
          'ELECTRONICS',
          'ENERGY',
          'ENGINEERING',
          'FAST_MOVING_CONSUMER_GOODS',
          'FINANCIAL',
          'FINTECH',
          'FOOD_AND_BEVERAGE',
          'GOVERNMENT',
          'HEALTHCARE',
          'HOSPITALITY',
          'INSURANCE',
          'JEWELRY',
          'LEGAL',
          'MANUFACTURING',
          'MEDIA',
          'NOT_FOR_PROFIT',
          'OIL_AND_GAS',
          'ONLINE',
          'PROFESSIONAL_SERVICES',
          'RAW_MATERIALS',
          'REAL_ESTATE',
          'RELIGION',
          'RETAIL',
          'TECHNOLOGY',
          'TELECOMMUNICATIONS',
          'TRANSPORTATION',
          'TRAVEL'
        )
        .required(),
      website: Joi.string().uri().optional().allow(''),
      email: Joi.string().email().required(),
      companySize: Joi.string()
        .valid('1-10', '10-50', '50-100', '100-500', '500-1000', '1000-10000', '10000+')
        .optional(),
      socialMediaUrls: Joi.array().items(Joi.string().uri()).optional()
    }).required(),
    address: Joi.object({
      street: Joi.string().required().max(200),
      city: Joi.string().required().max(100),
      state: Joi.string().required().max(50),
      zipCode: Joi.string().required().max(10),
      country: Joi.string().default('US').max(2)
    }).required(),
    authorizedRep: Joi.object({
      firstName: Joi.string().required().max(50),
      lastName: Joi.string().required().max(50),
      email: Joi.string().email().required(),
      phone: Joi.string().required().max(20),
      title: Joi.string().required().max(100),
      jobPosition: Joi.string().valid('Director', 'GM', 'VP', 'CEO', 'CFO', 'General Counsel', 'Other').required()
    }).required(),
    campaign: a2pCampaignSchema.required(),
    phoneNumber: Joi.object({
      number: Joi.string()
        .required()
        .pattern(/^\+1\d{10}$/)
    }).required(),
    wizardRawData: Joi.object().unknown(true).optional()
  })
};
