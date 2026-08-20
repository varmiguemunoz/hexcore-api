import { caseTemplates } from './case.templates.js';
import { appointmentTemplates, appointmentOwnerTemplates } from './appointment.templates.js';
import { adminTemplates } from './admin.templates.js';
import { orderTemplates } from './order.templates.js';

export const emailTemplates = {
  ...caseTemplates,
  ...appointmentTemplates,
  ...orderTemplates
};

export const emailOwnerTemplates = {
  ...appointmentOwnerTemplates,
  ...adminTemplates
};
