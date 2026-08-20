-- Add raw_token column to walkin_devices so admins can regenerate the
-- QR / pair-link for an active device on demand.
-- The raw token is cleared when the device is revoked.

ALTER TABLE "walkin_devices"
    ADD COLUMN "raw_token" VARCHAR(255);
