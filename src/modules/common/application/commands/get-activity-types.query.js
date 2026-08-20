const ACTIVITY_TYPES = [
  { value: 'lead_created', label: 'Lead Created', icon: 'fa-user-plus', color: '#28a745' },
  { value: 'lead_updated', label: 'Lead Updated', icon: 'fa-user-edit', color: '#17a2b8' },
  { value: 'lead_status_changed', label: 'Lead Status Changed', icon: 'fa-exchange-alt', color: '#ffc107' },
  { value: 'case_created', label: 'Case Created', icon: 'fa-briefcase', color: '#007bff' },
  { value: 'case_updated', label: 'Case Updated', icon: 'fa-edit', color: '#17a2b8' },
  { value: 'case_status_changed', label: 'Case Status Changed', icon: 'fa-exchange-alt', color: '#ffc107' },
  { value: 'case_converted', label: 'Lead Converted to Case', icon: 'fa-arrow-right', color: '#28a745' },
  { value: 'case_archived', label: 'Case Archived', icon: 'fa-archive', color: '#6c757d' },
  { value: 'payment_received', label: 'Payment Received', icon: 'fa-dollar-sign', color: '#28a745' },
  { value: 'contact_created', label: 'Contact Created', icon: 'fa-address-book', color: '#007bff' },
  { value: 'contact_updated', label: 'Contact Updated', icon: 'fa-user-edit', color: '#17a2b8' },
  { value: 'company_created', label: 'Company Created', icon: 'fa-building', color: '#007bff' },
  { value: 'company_updated', label: 'Company Updated', icon: 'fa-edit', color: '#17a2b8' },
  { value: 'user_created', label: 'User Created', icon: 'fa-user-check', color: '#28a745' },
  { value: 'note_added', label: 'Note Added', icon: 'fa-sticky-note', color: '#ffc107' },
  { value: 'file_uploaded', label: 'File Uploaded', icon: 'fa-file-upload', color: '#17a2b8' },
  { value: 'appointment_scheduled', label: 'Appointment Scheduled', icon: 'fa-calendar-plus', color: '#007bff' },
  { value: 'call_logged', label: 'Call Logged', icon: 'fa-phone', color: '#28a745' },
  { value: 'email_sent', label: 'Email Sent', icon: 'fa-envelope', color: '#17a2b8' },
  { value: 'meeting_scheduled', label: 'Meeting Scheduled', icon: 'fa-handshake', color: '#007bff' },
  { value: 'other', label: 'Other Activity', icon: 'fa-bell', color: '#6c757d' }
];

export class GetActivityTypesQuery {
  async execute() {
    return ACTIVITY_TYPES;
  }
}
