'use strict';

/**
 * Canonical ENUM values for each table + column.
 * Used by migrations to sync enum constraints.
 * Shape: { tableName: { columnName: [...allowedValues] } }
 * Column names must match actual DB column names (snake_case, underscored: true).
 */
module.exports = {
  leads: {
    lead_source: [
      'Website',
      'Phone Call',
      'Referral',
      'Walk-in',
      'Email',
      'Social Media',
      'Advertisement',
      'Other',
      'Law Firm',
      'Clinic Website',
      'Digital Marketing',
      'Medical Provider',
      'Friends and Family',
      'walkin_other'
    ],
    referral_source_type: [
      'Attorney',
      'Doctor',
      'Clinic',
      'Law Firm',
      'Medical Clinic',
      'Insurance',
      'Business',
      'Other',
      'Individual',
      'Website'
    ],
    status: [
      'new_lead',
      'attemp_contact',
      'progress_contact',
      'contacted',
      'converted',
      'qualified_ready_convert',
      'disqualified_no_case',
      'disqualified_out_of_scope'
    ],
    priority: ['low', 'medium', 'high']
  },

  cases: {
    status: [
      'new_case',
      'intake_in_progress',
      'to_be_scheduled',
      'active_in_treatment',
      'treatment_completed',
      'awaiting_settlement_payment',
      'paid_in_full',
      'review_request',
      'closed_archived',
      'intake',
      'treatment',
      'legal',
      'completed',
      'archived'
    ],
    priority: ['low', 'medium', 'high'],
    payment_status: ['pending', 'partial', 'paid', 'overdue'],
    archive_reason: ['settled', 'dismissed', 'transferred', 'completed', 'other']
  },

  appointments: {
    appointment_type: ['new_patient', 'follow_up', 'consultation', 'procedure', 'other'],
    status: ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show']
  },

  companies: {
    company_type: [
      'Clinic \u2014 Owned',
      'Clinic \u2014 In-Network',
      'Clinic \u2014 Partner',
      'Clinic \u2014 Other',
      'Law Firm'
    ],
    employee_count: ['1-10', '11-50', '51-200', '201-500', '500+'],
    partnership_status: ['active', 'inactive', 'pending', 'suspended'],
    commission_type: ['percentage', 'flat_fee', 'tiered']
  },

  files: {
    entity_type: ['lead', 'case', 'contact', 'company', 'user', 'organization'],
    category: [
      'medical_records',
      'legal_documents',
      'insurance_documents',
      'correspondence',
      'photos',
      'reports',
      'contracts',
      'identification',
      'financial',
      'other'
    ],
    upload_source: ['web_upload', 'email_attachment', 'api_upload', 'import', 'system'],
    access_level: ['private', 'organization', 'case_team', 'public'],
    processing_status: ['pending', 'processing', 'completed', 'failed'],
    virus_scan_status: ['pending', 'scanning', 'clean', 'infected', 'failed']
  },

  notifications: {
    type: [
      'lead_assigned',
      'lead_created',
      'lead_updated',
      'lead_status_changed',
      'lead_converted',
      'case_assigned',
      'case_created',
      'case_updated',
      'case_status_changed',
      'case_archived',
      'case_payment_received',
      'contact_interaction',
      'company_referral',
      'appointment_reminder',
      'appointment_scheduled',
      'appointment_cancelled',
      'payment_overdue',
      'payment_received',
      'user_invited',
      'user_role_changed',
      'system_maintenance',
      'system_update',
      'custom',
      'company_created',
      'company_updated'
    ],
    entity_type: ['lead', 'case', 'contact', 'company', 'user', 'organization', 'system']
  }
};
