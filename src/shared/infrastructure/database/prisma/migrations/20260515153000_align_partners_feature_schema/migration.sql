-- Partners Schema v1 alignment

-- CreateEnum
CREATE TYPE "enum_partners_partner_type" AS ENUM ('law_firm', 'medical_clinic', 'other');
CREATE TYPE "enum_partners_relationship_status" AS ENUM ('prospect', 'active', 'inactive', 'blacklisted');
CREATE TYPE "enum_partners_referral_direction" AS ENUM ('inbound', 'outbound', 'bi_directional');

-- Catalog timestamps
ALTER TABLE "practice_areas" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "practice_areas" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "partner_contact_roles" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "partner_contact_roles" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Partner contacts: audit columns, drop notes
ALTER TABLE "partner_contacts" ADD COLUMN IF NOT EXISTS "created_by" INTEGER;
ALTER TABLE "partner_contacts" ADD COLUMN IF NOT EXISTS "updated_by" INTEGER;

UPDATE "partner_contacts" pc
SET "created_by" = p."created_by"
FROM "partners" p
WHERE pc."partner_id" = p."id" AND pc."created_by" IS NULL;

UPDATE "partner_contacts" pc
SET "role_id" = (SELECT id FROM "partner_contact_roles" ORDER BY "display_order", "id" LIMIT 1)
WHERE pc."role_id" IS NULL;

ALTER TABLE "partner_contacts" DROP COLUMN IF EXISTS "notes";

-- Partners: staging columns for enum migration
ALTER TABLE "partners" ADD COLUMN IF NOT EXISTS "partner_type_new" "enum_partners_partner_type";
ALTER TABLE "partners" ADD COLUMN IF NOT EXISTS "relationship_status_new" "enum_partners_relationship_status";
ALTER TABLE "partners" ADD COLUMN IF NOT EXISTS "referral_direction_new" "enum_partners_referral_direction";

UPDATE "partners" SET "partner_type_new" = CASE
  WHEN LOWER(REPLACE("partner_type", ' ', '_')) IN ('law_firm', 'lawfirm', 'law') THEN 'law_firm'::"enum_partners_partner_type"
  WHEN LOWER(REPLACE("partner_type", ' ', '_')) IN ('medical_clinic', 'medical', 'clinic') THEN 'medical_clinic'::"enum_partners_partner_type"
  ELSE 'other'::"enum_partners_partner_type"
END
WHERE "partner_type_new" IS NULL;

UPDATE "partners" SET "relationship_status_new" = CASE
  WHEN LOWER("relationship_status") IN ('active') THEN 'active'::"enum_partners_relationship_status"
  WHEN LOWER("relationship_status") IN ('inactive') THEN 'inactive'::"enum_partners_relationship_status"
  WHEN LOWER("relationship_status") IN ('blacklisted') THEN 'blacklisted'::"enum_partners_relationship_status"
  ELSE 'prospect'::"enum_partners_relationship_status"
END
WHERE "relationship_status_new" IS NULL;

UPDATE "partners" SET "referral_direction_new" = CASE
  WHEN LOWER(REPLACE(COALESCE("referral_direction", ''), ' ', '_')) IN ('inbound') THEN 'inbound'::"enum_partners_referral_direction"
  WHEN LOWER(REPLACE(COALESCE("referral_direction", ''), ' ', '_')) IN ('outbound') THEN 'outbound'::"enum_partners_referral_direction"
  WHEN LOWER(REPLACE(COALESCE("referral_direction", ''), ' ', '_')) IN ('bi_directional', 'bidirectional', 'bi-directional') THEN 'bi_directional'::"enum_partners_referral_direction"
  ELSE 'inbound'::"enum_partners_referral_direction"
END
WHERE "referral_direction_new" IS NULL;

UPDATE "partners" SET "general_email" = CONCAT('partner-', "id", '@placeholder.local')
WHERE "general_email" IS NULL OR BTRIM("general_email") = '';

-- onboarding_date: TIMESTAMPTZ -> DATE
ALTER TABLE "partners" ALTER COLUMN "onboarding_date" TYPE DATE USING (
  CASE WHEN "onboarding_date" IS NULL THEN NULL ELSE ("onboarding_date" AT TIME ZONE 'UTC')::date END
);

ALTER TABLE "partners" DROP COLUMN "partner_type";
ALTER TABLE "partners" DROP COLUMN "relationship_status";
ALTER TABLE "partners" DROP COLUMN "referral_direction";

ALTER TABLE "partners" RENAME COLUMN "partner_type_new" TO "partner_type";
ALTER TABLE "partners" RENAME COLUMN "relationship_status_new" TO "relationship_status";
ALTER TABLE "partners" RENAME COLUMN "referral_direction_new" TO "referral_direction";

ALTER TABLE "partners" ALTER COLUMN "partner_type" SET NOT NULL;
ALTER TABLE "partners" ALTER COLUMN "relationship_status" SET NOT NULL;
ALTER TABLE "partners" ALTER COLUMN "relationship_status" SET DEFAULT 'prospect';
ALTER TABLE "partners" ALTER COLUMN "referral_direction" SET NOT NULL;
ALTER TABLE "partners" ALTER COLUMN "general_email" SET NOT NULL;

ALTER TABLE "partner_contacts" ALTER COLUMN "role_id" SET NOT NULL;
ALTER TABLE "partner_contacts" ALTER COLUMN "created_by" SET NOT NULL;

-- FK: partners.organization_id CASCADE
ALTER TABLE "partners" DROP CONSTRAINT IF EXISTS "partners_organization_id_fkey";
ALTER TABLE "partners" ADD CONSTRAINT "partners_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- FK: partners audit -> users
ALTER TABLE "partners" DROP CONSTRAINT IF EXISTS "partners_created_by_fkey";
ALTER TABLE "partners" ADD CONSTRAINT "partners_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "partners" DROP CONSTRAINT IF EXISTS "partners_updated_by_fkey";
ALTER TABLE "partners" ADD CONSTRAINT "partners_updated_by_fkey"
  FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- FK: partner_contacts audit -> users
ALTER TABLE "partner_contacts" DROP CONSTRAINT IF EXISTS "partner_contacts_created_by_fkey";
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "partner_contacts" DROP CONSTRAINT IF EXISTS "partner_contacts_updated_by_fkey";
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_updated_by_fkey"
  FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- One primary contact per partner (soft-delete aware)
CREATE UNIQUE INDEX IF NOT EXISTS "idx_one_primary_per_partner"
  ON "partner_contacts"("partner_id")
  WHERE "is_primary" = true AND "deleted_at" IS NULL;
