import { appointmentSmsTemplates } from './appointment.templates.js';
import { leadSmsTemplates } from './lead.templates.js';
import { walkinSmsTemplates } from './walkin.templates.js';

export const smsTemplates = {
  ...appointmentSmsTemplates,
  ...leadSmsTemplates,
  ...walkinSmsTemplates
};
