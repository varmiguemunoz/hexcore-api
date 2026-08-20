CREATE TABLE IF NOT EXISTS "comm_a2p_registrations" (
  "id" SERIAL PRIMARY KEY,
  "organization_id" INTEGER NOT NULL UNIQUE,
  "status" VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
  "customer_profile_sid" VARCHAR(64),
  "trust_product_sid" VARCHAR(64),
  "end_user_biz_info_sid" VARCHAR(64),
  "end_user_auth_rep_sid" VARCHAR(64),
  "address_sid" VARCHAR(64),
  "supporting_doc_sid" VARCHAR(64),
  "trust_product_end_user_sid" VARCHAR(64),
  "brand_sid" VARCHAR(64),
  "brand_status" VARCHAR(30),
  "messaging_service_sid" VARCHAR(64),
  "campaign_sid" VARCHAR(64),
  "phone_number_sid" VARCHAR(64),
  "phone_number" VARCHAR(20),
  "wizard_payload" JSONB,
  "error_message" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  CONSTRAINT "comm_a2p_registrations_organization_id_fkey"
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "comm_a2p_registrations_organization_id_idx"
  ON "comm_a2p_registrations"("organization_id");
