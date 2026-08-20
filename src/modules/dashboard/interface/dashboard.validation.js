import Joi from 'joi';

export const dashboardValidations = {
  timeframe: Joi.object().keys({
    timeframe: Joi.number().integer().min(1).max(365).optional()
  }),

  activityLimit: Joi.object().keys({
    limit: Joi.number().integer().min(1).max(100).optional()
  }),

  notificationQuery: Joi.object().keys({
    limit: Joi.number().integer().min(1).max(50).optional(),
    unreadOnly: Joi.boolean().optional()
  }),

  exportFormat: Joi.object().keys({
    format: Joi.string().optional().valid('json', 'csv', 'excel').default('json'),
    timeframe: Joi.number().integer().min(1).max(365).optional().default(30)
  }),

  monthlyTimeframe: Joi.object().keys({
    timeframe: Joi.number().integer().min(1).max(24).optional()
  })
};
