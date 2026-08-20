export const CASE_STATUSES = new Set([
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
]);

export const PAYMENT_STATUSES = new Set(['pending', 'partial', 'paid', 'overdue']);
