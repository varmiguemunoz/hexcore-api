-- Migration: add_mfa_enforcement
-- Adds mfa_required_since to organizations, fixes mfa_method default on users,
-- and backfills mfa_required_since for all existing organizations so that the
-- grace period clock starts from deploy day (not from org creation date).

-- 1. Add mfa_required_since to organizations
ALTER TABLE "organizations"
  ADD COLUMN IF NOT EXISTS "mfa_required_since" TIMESTAMPTZ;

-- 2. Backfill: existing orgs get mfa_required_since = now() so that the grace
--    period runs from deploy day, not from org creation (which may be in the past).
UPDATE "organizations"
SET "mfa_required_since" = NOW()
WHERE "mfa_required_since" IS NULL;

-- 3. Change default of mfa_required from false to true for all new organizations.
ALTER TABLE "organizations"
  ALTER COLUMN "mfa_required" SET DEFAULT true;

-- 4. Fix mfa_method column on users: ensure it exists with the correct default.
--    These columns were added in a previous schema edit without a migration, so
--    we use IF NOT EXISTS to be safe.
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "mfa_secret" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "mfa_enrolled_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "mfa_method" VARCHAR(50) DEFAULT 'totp';

-- 5. If mfa_method column already existed with no default, set it now.
ALTER TABLE "users"
  ALTER COLUMN "mfa_method" SET DEFAULT 'totp';
