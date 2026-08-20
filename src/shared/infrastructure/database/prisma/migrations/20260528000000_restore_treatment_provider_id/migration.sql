
ALTER TABLE "case_treatments" ADD COLUMN IF NOT EXISTS "treatment_provider_id" INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'case_treatments_treatment_provider_id_fkey'
  ) THEN
    ALTER TABLE "case_treatments" ADD CONSTRAINT "case_treatments_treatment_provider_id_fkey"
      FOREIGN KEY ("treatment_provider_id") REFERENCES "clinics"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "case_treatments_treatment_provider_id_idx" ON "case_treatments"("treatment_provider_id");
