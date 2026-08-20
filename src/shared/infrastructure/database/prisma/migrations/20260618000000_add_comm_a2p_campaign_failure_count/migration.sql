ALTER TABLE "comm_a2p_registrations"
  ADD COLUMN IF NOT EXISTS "campaign_failure_count" INTEGER NOT NULL DEFAULT 0;
