// NOTE: These models do not include a `deletedAt` field in their schema:
// - Permission
// - PartnerContactRole
// - CaseTreatmentDiagnosis
// - CaseSequence

export const SOFT_DELETE_MODELS = new Set([
  'User',
  'Organization',
  'Role',
  'Patient',
  'Partner',
  'Clinic',
  'SchClinicLocation',
  'SchProvider',
  'SchAppointmentType',
  'OrganizationAccount',
  'PartnerContact',
  'Lead',
  'Appointment',
  'CaseTreatment',
  'Task',
  'CaseFile'
]);
