-- MIGRATION LOG: hexcore Financial & Case Details Synchronization
-- Date: 2026-05-13
-- Description: This migration adds missing fields to the 'cases' table to align the database with the Frontend UI requirements.
-- Rationale: Several fields in the "Billing & Payments" and "Case Information" tabs were being ignored or returned as null due to missing database columns.

-- 1. ADD FINANCIAL & BILLING FIELDS
-- Purpose: Support full tracking of payments, settlement expectations, and legal/referral metadata.
ALTER TABLE "cases" 
ADD COLUMN IF NOT EXISTS "payment_status" VARCHAR(50),
ADD COLUMN IF NOT EXISTS "expected_payment" DECIMAL(12, 2),
ADD COLUMN IF NOT EXISTS "payment_received" DECIMAL(12, 2),
ADD COLUMN IF NOT EXISTS "payment_date" DATE,
ADD COLUMN IF NOT EXISTS "payment_notes" TEXT,
ADD COLUMN IF NOT EXISTS "expected_settlement" DECIMAL(12, 2),
ADD COLUMN IF NOT EXISTS "attorney_contact" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "referral_status" VARCHAR(50),
ADD COLUMN IF NOT EXISTS "referral_agreement" VARCHAR(50);

-- 2. ADD CASE DETAILS & INCIDENT FIELDS
-- Purpose: Capture specific case metadata, injury severity, and attribution data.
ALTER TABLE "cases"
ADD COLUMN IF NOT EXISTS "incident_type" VARCHAR(100),
ADD COLUMN IF NOT EXISTS "priority" VARCHAR(50),
ADD COLUMN IF NOT EXISTS "major_or_minor_injury" VARCHAR(50),
ADD COLUMN IF NOT EXISTS "lead_source" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "law_firm_name" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "referral_source" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "referral_attribution" VARCHAR(255);

-- 3. INDEXING (Optional but Recommended)
-- Purpose: Optimize performance for common lookups.
CREATE INDEX IF NOT EXISTS "idx_cases_payment_status" ON "cases"("payment_status", "organization_id");
CREATE INDEX IF NOT EXISTS "idx_cases_priority" ON "cases"("priority", "organization_id");

-- NOTES FOR ARCHITECT:
-- - The decimal fields use (12, 2) precision to match existing financial columns.
-- - 'law_firm_name' was added as a direct field to avoid over-complicating contact relations for simple attribution.
-- - These changes were applied via Prisma 'db push' during stabilization but require formal migration scripts for production.
