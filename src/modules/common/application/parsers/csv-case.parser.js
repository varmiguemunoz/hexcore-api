import { parseCsvFile, findUnknownHeaders, rowToObject, resolveAliases } from '../utils/csv-import.utils.js';
import { CASE_STATUSES } from '../../../case/domain/case.constants.js';

// ── Header alias map ──────────────────────────────────────────────────────────

export const CASE_HEADER_ALIASES = {
  caseNumber: ['case_number'],
  description: ['case_description'],
  incidentDate: ['incident_date'],
  incidentType: ['incident_type', 'case_type'],
  status: [],
  priority: [],
  originalLeadId: ['original_lead_id', 'lead_id'],
  referralSourceName: ['referral_source'],
  assignedTo: ['assigned_to'],
  referralContactId: ['referral_contact_id'],
  notes: [],
  legalNotes: ['legal_notes'],
  totalBilled: ['total_billed'],
  amountAgreed: ['amount_agreed'],
  amountPaid: ['amount_paid'],
  outstandingBalance: ['outstanding_balance'],
  lienType: ['lien_type'],
  lienStatus: ['lien_status'],
  firstName: ['first_name'],
  middleName: ['middle_name'],
  lastName: ['last_name'],
  email: ['patient_email', 'patientemail'],
  phone: ['patient_phone', 'patientphone'],
  dateOfBirth: ['date_of_birth', 'dob', 'patient_dob'],
  gender: [],
  preferredLanguage: ['preferred_language'],
  preferredContact: ['preferred_contact'],
  emergencyContactName: ['emergency_contact_name'],
  emergencyContactPhone: ['emergency_contact_phone'],
  emergencyContactRelation: ['emergency_contact_relation'],
  address: ['address1', 'street'],
  city: [],
  state: [],
  zipCode: ['zip', 'zipcode', 'zip_code']
};

// ── Enum / constant sets ──────────────────────────────────────────────────────

export { CASE_STATUSES };
export const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);

// ── Parse function ────────────────────────────────────────────────────────────

export async function parseCaseCsv(file, { maxRows = 1000 } = {}) {
  const parsed = await parseCsvFile(file, { maxRows });
  const unknownHeaders = findUnknownHeaders(parsed.headers, CASE_HEADER_ALIASES);

  const rows = parsed.rows.map((item) => {
    const rawRow = rowToObject(parsed.headers, item.cells);
    const row = resolveAliases(rawRow, CASE_HEADER_ALIASES);
    return { rowNumber: item.rowNumber, row };
  });

  return { rows, unknownHeaders };
}
