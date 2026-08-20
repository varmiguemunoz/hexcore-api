-- Add is_mock flag to comm_a2p_registrations
-- Used to distinguish mock (dev/test) registrations from real production ones.
-- Mock registrations are created via POST /a2p/mock/register and are excluded
-- from background sync jobs and SMS sending.

ALTER TABLE "comm_a2p_registrations"
  ADD COLUMN "is_mock" BOOLEAN NOT NULL DEFAULT false;
