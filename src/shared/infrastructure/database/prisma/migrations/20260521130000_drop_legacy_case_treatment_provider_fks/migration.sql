DO $$
DECLARE orphan_count INT;
BEGIN
  SELECT COUNT(*) INTO orphan_count
  FROM "case_treatments"
  WHERE "treatment_provider_id" IS NULL
    AND "medical_provider_partner_id" IS NOT NULL
    AND "medical_provider_clinic_id" IS NULL;

  IF orphan_count > 0 THEN
    RAISE EXCEPTION 'Refusing to drop legacy provider FKs: % case_treatments still link via partner-only medical_provider_partner_id', orphan_count;
  END IF;
END $$;

ALTER TABLE "case_treatments" DROP CONSTRAINT IF EXISTS "case_treatments_medical_provider_partner_id_fkey";
ALTER TABLE "case_treatments" DROP CONSTRAINT IF EXISTS "case_treatments_medical_provider_clinic_id_fkey";

ALTER TABLE "case_treatments" DROP COLUMN IF EXISTS "medical_provider_partner_id";
ALTER TABLE "case_treatments" DROP COLUMN IF EXISTS "medical_provider_clinic_id";
