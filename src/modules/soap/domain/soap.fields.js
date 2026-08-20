export const CASE_SELECT = {
  id: true,
  patientId: true,
  incidentDate: true,
  organizationId: true
};

const TEMPLATE_FULL_SELECT = { select: { id: true, key: true, name: true, fields: true } };
const TEMPLATE_SUMMARY_SELECT = { select: { id: true, key: true, name: true } };

export const SOAP_NOTE_INCLUDE = {
  template: TEMPLATE_FULL_SELECT
};

export const SOAP_NOTE_FULL_INCLUDE = {
  template: TEMPLATE_FULL_SELECT,
  versions: { orderBy: { version: 'desc' } }
};

export const SOAP_NOTE_LIST_INCLUDE = {
  template: TEMPLATE_SUMMARY_SELECT
};
