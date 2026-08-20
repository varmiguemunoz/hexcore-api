ALTER TABLE "comm_a2p_registrations"
  ADD COLUMN IF NOT EXISTS "campaign_status" VARCHAR(20);
