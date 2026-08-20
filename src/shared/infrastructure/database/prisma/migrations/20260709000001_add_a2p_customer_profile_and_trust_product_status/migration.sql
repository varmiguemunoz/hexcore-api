-- Add nullable status columns so the poller can persist Twilio-side
-- customer profile / trust product status (e.g. 'twilio-rejected') and
-- surface early-stage rejection in the UI.

ALTER TABLE "comm_a2p_registrations"
  ADD COLUMN "customer_profile_status" VARCHAR(30),
  ADD COLUMN "trust_product_status" VARCHAR(30);
