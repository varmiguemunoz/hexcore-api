import { prisma } from '../shared/infrastructure/database/prisma/prisma.client.js';
import { logger, safeError } from '../shared/infrastructure/logging/logger.js';
import { CLINIC_MEDICAL_PRACTICE_AREA_CATALOG } from '../shared/constants/clinic-medical-practice-areas.catalog.js';

const scriptLogger = logger.child({ module: 'seed-global-lookups' });

// ── InjuryType ────────────────────────────────────────────────────────────────

const DEFAULT_INJURY_TYPES = [
  { code: 'personal_injury_mva', name: 'Motor Vehicle Accident (MVA)', displayOrder: 0 },
  { code: 'slip_and_fall', name: 'Slip and Fall', displayOrder: 1 },
  { code: 'workplace_accident', name: 'Workplace Accident', displayOrder: 2 },
  { code: 'medical_malpractice', name: 'Medical Malpractice', displayOrder: 3 },
  { code: 'product_liability', name: 'Product Liability', displayOrder: 4 },
  { code: 'premises_liability', name: 'Premises Liability', displayOrder: 5 },
  { code: 'dog_bite', name: 'Dog Bite', displayOrder: 6 },
  { code: 'wrongful_death', name: 'Wrongful Death', displayOrder: 7 },
  { code: 'assault_battery', name: 'Assault & Battery', displayOrder: 8 },
  { code: 'construction_accident', name: 'Construction Accident', displayOrder: 9 },
  { code: 'nursing_home_abuse', name: 'Nursing Home Abuse', displayOrder: 10 },
  { code: 'other', name: 'Other', displayOrder: 99 }
];

// ── PracticeArea ──────────────────────────────────────────────────────────────

// Partners feature catalog (Partners Schema v1 — 4 rows)
const DEFAULT_PRACTICE_AREAS = [
  { code: 'personal_injury_mva', name: 'Personal Injury - MVA', displayOrder: 1 },
  { code: 'workers_comp', name: "Worker's Comp", displayOrder: 2 },
  { code: 'medical_malpractice', name: 'Medical Malpractice', displayOrder: 3 },
  { code: 'product_liability', name: 'Product Liability', displayOrder: 4 }
];

// ── MedicalPracticeArea (clinic wizard catalog; shared constant) ─────────────

// ── PartnerContactRole ────────────────────────────────────────────────────────

// Partners feature catalog (Partners Schema v1 — 11 rows)
const DEFAULT_PARTNER_CONTACT_ROLES = [
  { code: 'ceo_owner', name: 'CEO/Owner', displayOrder: 1 },
  { code: 'managing_partner', name: 'Managing Partner', displayOrder: 2 },
  { code: 'medical_director', name: 'Medical Director', displayOrder: 3 },
  { code: 'doctor', name: 'Doctor', displayOrder: 4 },
  { code: 'associate_attorney', name: 'Associate Attorney', displayOrder: 5 },
  { code: 'paralegal', name: 'Paralegal', displayOrder: 6 },
  { code: 'case_manager', name: 'Case Manager', displayOrder: 7 },
  { code: 'clinic_manager', name: 'Clinic Manager', displayOrder: 8 },
  { code: 'practice_manager', name: 'Practice Manager', displayOrder: 9 },
  { code: 'medical_staff', name: 'Medical Staff', displayOrder: 10 },
  { code: 'front_desk_intake', name: 'Front Desk / Intake', displayOrder: 11 }
];

// ── Seeder ────────────────────────────────────────────────────────────────────

export async function seedGlobalLookups() {
  try {
    await prisma.$connect();

    // InjuryType
    for (const item of DEFAULT_INJURY_TYPES) {
      await prisma.injuryType.upsert({
        where: { code: item.code },
        update: {},
        create: item
      });
    }

    // PracticeArea
    for (const item of DEFAULT_PRACTICE_AREAS) {
      await prisma.practiceArea.upsert({
        where: { code: item.code },
        update: { name: item.name, displayOrder: item.displayOrder, active: true },
        create: item
      });
    }

    // MedicalPracticeArea (hexcore Clinics wizard — 13 rows, fixed ids on create)
    for (const item of CLINIC_MEDICAL_PRACTICE_AREA_CATALOG) {
      await prisma.medicalPracticeArea.upsert({
        where: { code: item.code },
        update: { name: item.name, displayOrder: item.displayOrder },
        create: { id: item.id, code: item.code, name: item.name, displayOrder: item.displayOrder }
      });
    }

    await prisma.$executeRawUnsafe(
      `SELECT setval(
        pg_get_serial_sequence('medical_practice_areas', 'id'),
        GREATEST((SELECT COALESCE(MAX(id), 1) FROM medical_practice_areas), 1)
      )`
    );

    // PartnerContactRole
    for (const item of DEFAULT_PARTNER_CONTACT_ROLES) {
      await prisma.partnerContactRole.upsert({
        where: { code: item.code },
        update: { name: item.name, displayOrder: item.displayOrder, active: true },
        create: item
      });
    }

    scriptLogger.info('Global lookup seed completed', {
      operation: 'startup.event',
      step: 'seed_global_lookups',
      injuryTypes: DEFAULT_INJURY_TYPES.length,
      practiceAreas: DEFAULT_PRACTICE_AREAS.length,
      medicalPracticeAreas: CLINIC_MEDICAL_PRACTICE_AREA_CATALOG.length,
      partnerContactRoles: DEFAULT_PARTNER_CONTACT_ROLES.length
    });

    return { success: true };
  } catch (error) {
    scriptLogger.error('Global lookup seed failed', {
      operation: 'startup.event',
      step: 'seed_global_lookups',
      error: safeError(error)
    });
    return { success: false, message: error.message };
  }
}
