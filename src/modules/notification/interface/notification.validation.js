import Joi from 'joi';

export const notificationValidations = {
  notificationIdParam: Joi.object({
    notificationId: Joi.number().required()
  }),

  registerToken: Joi.object({
    fcmToken: Joi.string().required().min(1).messages({
      'string.empty': 'FCM token is required',
      'any.required': 'FCM token is required'
    })
  })
};
