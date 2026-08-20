-- Clinics feature alignment: status, column renames, business_hours JSONB, location enums

CREATE TYPE "enum_clinic_status" AS ENUM ('active', 'inactive');
CREATE TYPE "enum_clinic_location_type" AS ENUM ('owned', 'affiliated');

ALTER TABLE "clinics" ADD COLUMN "status" "enum_clinic_status" NOT NULL DEFAULT 'active';

ALTER TABLE "clinics" RENAME COLUMN "provider_name" TO "provider_doctor_name";
ALTER TABLE "clinics" RENAME COLUMN "phone" TO "provider_phone";
ALTER TABLE "clinics" RENAME COLUMN "email" TO "provider_email";
ALTER TABLE "clinics" RENAME COLUMN "note" TO "provider_note";
ALTER TABLE "clinics" RENAME COLUMN "address1" TO "address_line_1";
ALTER TABLE "clinics" RENAME COLUMN "address2" TO "address_line_2";
ALTER TABLE "clinics" RENAME COLUMN "zip" TO "zip_code";

ALTER TABLE "clinics" ADD COLUMN "business_hours" JSONB;
UPDATE "clinics"
SET "business_hours" = jsonb_build_object('preset', "hours")
WHERE "hours" IS NOT NULL AND btrim("hours") <> '';
ALTER TABLE "clinics" DROP COLUMN "hours";

DO $$
DECLARE bad_count BIGINT;
BEGIN
  SELECT count(*) INTO bad_count
  FROM "clinics"
  WHERE "location_type" IS NOT NULL
    AND btrim("location_type") <> ''
    AND lower("location_type") NOT IN ('owned', 'owned-clinic', 'affiliated', 'affiliated-clinic')
    AND lower("location_type") NOT LIKE '%owned%'
    AND lower("location_type") NOT LIKE '%affiliat%';
  IF bad_count > 0 THEN
    RAISE EXCEPTION 'clinics.location_type has % unmappable rows; clean data before migrating', bad_count;
  END IF;
END $$;

UPDATE "clinics"
SET "location_type" = CASE
  WHEN "location_type" IS NULL OR btrim("location_type") = '' THEN 'owned'
  WHEN lower("location_type") IN ('owned', 'owned-clinic') OR lower("location_type") LIKE '%owned%' THEN 'owned'
  WHEN lower("location_type") IN ('affiliated', 'affiliated-clinic') OR lower("location_type") LIKE '%affiliat%' THEN 'affiliated'
END;

ALTER TABLE "clinics"
  ALTER COLUMN "location_type" TYPE "enum_clinic_location_type"
  USING ("location_type"::"enum_clinic_location_type");

ALTER TABLE "clinics" ALTER COLUMN "city" DROP NOT NULL;
ALTER TABLE "clinics" ALTER COLUMN "zip_code" DROP NOT NULL;
ALTER TABLE "clinics" ALTER COLUMN "state" TYPE VARCHAR(50);

ALTER TABLE "clinics" DROP CONSTRAINT IF EXISTS "clinics_organization_id_fkey";
ALTER TABLE "clinics"
  ADD CONSTRAINT "clinics_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "clinics_organization_id_active_idx"
  ON "clinics"("organization_id")
  WHERE "deleted_at" IS NULL;

ALTER TABLE "medical_practice_areas"
  ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;
