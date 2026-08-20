import { prisma } from '../shared/infrastructure/database/prisma/prisma.client.js';
import { logger, safeError } from '../shared/infrastructure/logging/logger.js';

const scriptLogger = logger.child({ module: 'seed-statuses' });

// ── Default Lead Statuses (global — no organizationId) ────────────────────────

const DEFAULT_LEAD_STATUSES = [
  { code: 'new_lead', name: 'New Lead', color: '#3B82F6', displayOrder: 0, isSystem: true },
  { code: 'attemp_contact', name: 'Attempting Contact', color: '#F59E0B', displayOrder: 1, isSystem: true },
  { code: 'progress_contact', name: 'Contact In Progress', color: '#8B5CF6', displayOrder: 2, isSystem: true },
  { code: 'contacted', name: 'Contacted', color: '#06B6D4', displayOrder: 3, isSystem: true },
  {
    code: 'qualified_ready_convert',
    name: 'Qualified / Ready to Convert',
    color: '#10B981',
    displayOrder: 4,
    isSystem: true
  },
  { code: 'converted', name: 'Converted', color: '#22C55E', displayOrder: 5, isSystem: true },
  { code: 'disqualified_no_case', name: 'Disqualified — No Case', color: '#EF4444', displayOrder: 6, isSystem: true },
  {
    code: 'disqualified_out_of_scope',
    name: 'Disqualified — Out of Scope',
    color: '#6B7280',
    displayOrder: 7,
    isSystem: true
  }
];

// ── Default Case Statuses (global — no organizationId) ────────────────────────

const DEFAULT_CASE_STATUSES = [
  { code: 'new_case', name: 'New Case', color: '#3B82F6', displayOrder: 0, isSystem: true },
  { code: 'intake_in_progress', name: 'Intake In Progress', color: '#F59E0B', displayOrder: 1, isSystem: true },
  { code: 'to_be_scheduled', name: 'To Be Scheduled', color: '#8B5CF6', displayOrder: 2, isSystem: true },
  { code: 'active_in_treatment', name: 'Active In Treatment', color: '#06B6D4', displayOrder: 3, isSystem: true },
  { code: 'treatment_completed', name: 'Treatment Completed', color: '#10B981', displayOrder: 4, isSystem: true },
  {
    code: 'awaiting_settlement_payment',
    name: 'Awaiting Settlement / Payment',
    color: '#A855F7',
    displayOrder: 5,
    isSystem: true
  },
  { code: 'paid_in_full', name: 'Paid In Full', color: '#22C55E', displayOrder: 6, isSystem: true },
  { code: 'completed', name: 'Completed', color: '#16A34A', displayOrder: 7, isSystem: true },
  { code: 'archived', name: 'Archived', color: '#9CA3AF', displayOrder: 8, isSystem: true },
  { code: 'closed_archived', name: 'Closed / Archived', color: '#6B7280', displayOrder: 9, isSystem: true }
];

export async function seedDefaultStatuses() {
  try {
    await prisma.$connect();

    for (const status of DEFAULT_LEAD_STATUSES) {
      await prisma.leadStatus.upsert({
        where: { code: status.code },
        update: {},
        create: status
      });
    }

    for (const status of DEFAULT_CASE_STATUSES) {
      await prisma.caseStatus.upsert({
        where: { code: status.code },
        update: {},
        create: status
      });
    }

    scriptLogger.info('Global status seed completed', {
      operation: 'startup.event',
      step: 'seed_statuses',
      leadStatuses: DEFAULT_LEAD_STATUSES.length,
      caseStatuses: DEFAULT_CASE_STATUSES.length
    });

    return { success: true };
  } catch (error) {
    scriptLogger.error('Status seed failed', {
      operation: 'startup.event',
      step: 'seed_statuses',
      error: safeError(error)
    });
    return { success: false, message: error.message };
  }
}
