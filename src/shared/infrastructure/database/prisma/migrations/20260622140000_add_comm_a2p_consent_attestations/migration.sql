CREATE TABLE IF NOT EXISTS "comm_a2p_consent_attestations" (
  "id" SERIAL PRIMARY KEY,
  "organization_id" INTEGER NOT NULL,
  "lead_source" VARCHAR(250) NOT NULL,
  "lead_source_description" VARCHAR(255),
  "consent_confirmed" BOOLEAN NOT NULL DEFAULT false,
  "campaign_snapshot" JSONB,
  "attested_by_user_id" INTEGER NOT NULL,
  "attested_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  CONSTRAINT "comm_a2p_consent_attestations_organization_id_fkey"
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE,
  CONSTRAINT "comm_a2p_consent_attestations_attested_by_user_id_fkey"
    FOREIGN KEY ("attested_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS "comm_a2p_consent_attestations_organization_id_idx"
  ON "comm_a2p_consent_attestations"("organization_id");
