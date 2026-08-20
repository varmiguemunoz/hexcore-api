ALTER TABLE "comm_a2p_registrations"
  ADD COLUMN IF NOT EXISTS "wizard_raw_data" JSONB;
