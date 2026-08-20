import { prisma } from '../shared/infrastructure/database/prisma/prisma.client.js';
import { logger, safeError } from '../shared/infrastructure/logging/logger.js';

const scriptLogger = logger.child({ module: 'seed-org-catalogs' });

// ── ReferralSource ────────────────────────────────────────────────────────────

const DEFAULT_REFERRAL_SOURCES = [
  { code: 'attorney_referral', name: 'Attorney Referral', displayOrder: 0, isSystem: true },
  { code: 'medical_referral', name: 'Medical Referral', displayOrder: 1, isSystem: true },
  { code: 'patient_referral', name: 'Patient Referral', displayOrder: 2, isSystem: true },
  { code: 'digital_marketing', name: 'Digital Marketing', displayOrder: 3, isSystem: true },
  { code: 'social_media', name: 'Social Media', displayOrder: 4, isSystem: true },
  { code: 'website', name: 'Website', displayOrder: 5, isSystem: true },
  { code: 'phone_call', name: 'Phone Call', displayOrder: 6, isSystem: true },
  { code: 'walk_in', name: 'Walk-in', displayOrder: 7, isSystem: true },
  { code: 'advertisement', name: 'Advertisement', displayOrder: 8, isSystem: true },
  { code: 'friends_family', name: 'Friends & Family', displayOrder: 9, isSystem: true },
  { code: 'law_firm', name: 'Law Firm', displayOrder: 10, isSystem: true },
  { code: 'clinic', name: 'Clinic / Medical Provider', displayOrder: 11, isSystem: true },
  { code: 'other', name: 'Other', displayOrder: 99, isSystem: true }
];

// ── LeadMarketingChannel ──────────────────────────────────────────────────────

const DEFAULT_MARKETING_CHANNELS = [
  { code: 'google_ads', name: 'Google Ads', displayOrder: 0, isSystem: true },
  { code: 'facebook_ads', name: 'Facebook Ads', displayOrder: 1, isSystem: true },
  { code: 'instagram_ads', name: 'Instagram Ads', displayOrder: 2, isSystem: true },
  { code: 'seo_organic', name: 'SEO / Organic Search', displayOrder: 3, isSystem: true },
  { code: 'email_campaign', name: 'Email Campaign', displayOrder: 4, isSystem: true },
  { code: 'billboard', name: 'Billboard', displayOrder: 5, isSystem: true },
  { code: 'radio', name: 'Radio', displayOrder: 6, isSystem: true },
  { code: 'tv', name: 'Television', displayOrder: 7, isSystem: true },
  { code: 'direct_mail', name: 'Direct Mail', displayOrder: 8, isSystem: true },
  { code: 'referral_program', name: 'Referral Program', displayOrder: 9, isSystem: true },
  { code: 'other', name: 'Other', displayOrder: 99, isSystem: true }
];

// ── CaseFileCategory ──────────────────────────────────────────────────────────

const DEFAULT_FILE_CATEGORIES = [
  { code: 'medical_records', name: 'Medical Records', isSystem: true },
  { code: 'legal_documents', name: 'Legal Documents', isSystem: true },
  { code: 'insurance_documents', name: 'Insurance Documents', isSystem: true },
  { code: 'police_reports', name: 'Police Reports', isSystem: true },
  { code: 'photographs', name: 'Photographs / Evidence', isSystem: true },
  { code: 'billing_invoices', name: 'Billing & Invoices', isSystem: true },
  { code: 'correspondence', name: 'Correspondence', isSystem: true },
  { code: 'contracts', name: 'Contracts', isSystem: true },
  { code: 'identification', name: 'Identification', isSystem: true },
  { code: 'radiology_imaging', name: 'Radiology / Imaging', isSystem: true },
  { code: 'other', name: 'Other', isSystem: true }
];

// ── Per-org seeder ────────────────────────────────────────────────────────────

async function seedCatalogsForOrganization(organizationId) {
  for (const item of DEFAULT_REFERRAL_SOURCES) {
    await prisma.referralSource.upsert({
      where: { organizationId_code: { organizationId, code: item.code } },
      update: {},
      create: { organizationId, ...item }
    });
  }

  for (const item of DEFAULT_MARKETING_CHANNELS) {
    await prisma.leadMarketingChannel.upsert({
      where: { organizationId_code: { organizationId, code: item.code } },
      update: {},
      create: { organizationId, ...item }
    });
  }

  for (const item of DEFAULT_FILE_CATEGORIES) {
    await prisma.caseFileCategory.upsert({
      where: { organizationId_code: { organizationId, code: item.code } },
      update: {},
      create: { organizationId, ...item }
    });
  }
}

export async function seedOrgCatalogs() {
  try {
    await prisma.$connect();

    const organizations = await prisma.organization.findMany({
      where: { active: true },
      select: { id: true }
    });

    if (organizations.length === 0) {
      scriptLogger.info('No active organizations found — skipping org catalog seed', {
        operation: 'startup.event',
        step: 'seed_org_catalogs'
      });
      return { success: true, seeded: 0 };
    }

    for (const org of organizations) {
      await seedCatalogsForOrganization(org.id);
    }

    scriptLogger.info('Org catalog seed completed', {
      operation: 'startup.event',
      step: 'seed_org_catalogs',
      organizations: organizations.length,
      referralSources: DEFAULT_REFERRAL_SOURCES.length,
      marketingChannels: DEFAULT_MARKETING_CHANNELS.length,
      fileCategories: DEFAULT_FILE_CATEGORIES.length
    });

    return { success: true, seeded: organizations.length };
  } catch (error) {
    scriptLogger.error('Org catalog seed failed', {
      operation: 'startup.event',
      step: 'seed_org_catalogs',
      error: safeError(error)
    });
    return { success: false, message: error.message };
  }
}
