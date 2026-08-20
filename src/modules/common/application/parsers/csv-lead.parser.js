import { parseCsvFile, findUnknownHeaders, rowToObject, resolveAliases } from '../utils/csv-import.utils.js';

// ── Header alias map ──────────────────────────────────────────────────────────

export const LEAD_HEADER_ALIASES = {
  firstName: ['first_name', 'firstname'],
  middleName: ['middle_name', 'middlename'],
  lastName: ['last_name', 'lastname'],
  email: ['patient_email', 'patientemail'],
  phone: ['patient_phone', 'patientphone'],
  dateOfBirth: ['date_of_birth', 'dob', 'patient_dob', 'birthdate'],
  gender: [],
  preferredLanguage: ['preferred_language'],
  preferredContact: ['preferred_contact'],
  address: ['address1', 'street'],
  city: [],
  state: [],
  zipCode: ['zip', 'zipcode', 'zip_code', 'postal_code'],
  emergencyContactName: ['emergency_contact_name'],
  emergencyContactPhone: ['emergency_contact_phone'],
  emergencyContactRelation: ['emergency_contact_relation'],
  leadSource: ['lead_source', 'source'],
  status: [],
  priority: [],
  estimatedValue: ['estimated_value'],
  incidentType: ['incident_type'],
  incidentDate: ['incident_date'],
  incidentDescription: ['incident_description', 'description'],
  assignedTo: ['assigned_to'],
  legalRepresentationStatus: ['legal_representation_status', 'legal_status']
};

// ── Enum / constant sets ──────────────────────────────────────────────────────

export const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);

export const VALID_STATUSES = new Set([
  'new_lead',
  'attemp_contact',
  'progress_contact',
  'contacted',
  'converted',
  'qualified_ready_convert',
  'disqualified_no_case',
  'disqualified_out_of_scope'
]);

// ── Parse function ────────────────────────────────────────────────────────────

export async function parseLeadCsv(file, { maxRows = 1000 } = {}) {
  const parsed = await parseCsvFile(file, { maxRows });
  const unknownHeaders = findUnknownHeaders(parsed.headers, LEAD_HEADER_ALIASES);

  const rows = parsed.rows.map((item) => {
    const rawRow = rowToObject(parsed.headers, item.cells);
    const row = resolveAliases(rawRow, LEAD_HEADER_ALIASES);
    return { rowNumber: item.rowNumber, row };
  });

  return { rows, unknownHeaders };
}
