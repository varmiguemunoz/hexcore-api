-- Backfill treatment_provider_id from legacy medical_provider_clinic_id
UPDATE "case_treatments"
SET "treatment_provider_id" = "medical_provider_clinic_id"
WHERE "treatment_provider_id" IS NULL
  AND "medical_provider_clinic_id" IS NOT NULL;
