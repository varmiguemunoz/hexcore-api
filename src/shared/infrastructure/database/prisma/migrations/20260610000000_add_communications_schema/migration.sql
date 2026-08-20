CREATE TYPE "enum_comm_channel" AS ENUM ('sms', 'email');
CREATE TYPE "enum_comm_direction" AS ENUM ('inbound', 'outbound');
CREATE TYPE "enum_comm_message_status" AS ENUM ('pending', 'queued', 'sent', 'delivered', 'failed', 'read');
CREATE TYPE "enum_comm_conversation_status" AS ENUM ('open', 'closed', 'archived');

ALTER TABLE "contacts"
  ADD COLUMN "dnd_sms"   BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "dnd_email" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "dnd_calls" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "dnd_ai"    BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "comm_conversations" (
  "id"                    SERIAL PRIMARY KEY,
  "organization_id"       INTEGER NOT NULL,
  "contact_id"            INTEGER NOT NULL,
  "channel"               "enum_comm_channel" NOT NULL,
  "status"                "enum_comm_conversation_status" NOT NULL DEFAULT 'open',
  "assigned_to_id"        INTEGER,
  "last_message_at"       TIMESTAMPTZ(6),
  "last_message_preview"  VARCHAR(255),
  "unread_count"          INTEGER NOT NULL DEFAULT 0,
  "created_at"            TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  "updated_at"            TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),

  CONSTRAINT "comm_conversations_organization_id_fkey"
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE,
  CONSTRAINT "comm_conversations_contact_id_fkey"
    FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE CASCADE,
  CONSTRAINT "comm_conversations_assigned_to_id_fkey"
    FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL
);

CREATE UNIQUE INDEX "comm_conversations_org_contact_channel_key"
  ON "comm_conversations"("organization_id", "contact_id", "channel");
CREATE INDEX "comm_conversations_organization_id_idx"
  ON "comm_conversations"("organization_id");
CREATE INDEX "comm_conversations_contact_id_idx"
  ON "comm_conversations"("contact_id");
CREATE INDEX "comm_conversations_status_org_idx"
  ON "comm_conversations"("status", "organization_id");
CREATE INDEX "comm_conversations_last_message_at_idx"
  ON "comm_conversations"("last_message_at" DESC);

CREATE TABLE "comm_messages" (
  "id"                   BIGSERIAL PRIMARY KEY,
  "conversation_id"      INTEGER NOT NULL,
  "organization_id"      INTEGER NOT NULL,
  "direction"            "enum_comm_direction" NOT NULL,
  "channel"              "enum_comm_channel" NOT NULL,
  "body"                 TEXT NOT NULL,
  "status"               "enum_comm_message_status" NOT NULL DEFAULT 'pending',
  "from"                 VARCHAR(255) NOT NULL,
  "to"                   VARCHAR(255) NOT NULL,
  "sent_by_user_id"      INTEGER,
  "twilio_message_sid"   VARCHAR(64),
  "ses_message_id"       VARCHAR(255),
  "failure_reason"       TEXT,
  "read_at"              TIMESTAMPTZ(6),
  "delivered_at"         TIMESTAMPTZ(6),
  "metadata"             JSONB,
  "created_at"           TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  "updated_at"           TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),

  CONSTRAINT "comm_messages_conversation_id_fkey"
    FOREIGN KEY ("conversation_id") REFERENCES "comm_conversations"("id") ON DELETE CASCADE,
  CONSTRAINT "comm_messages_sent_by_user_id_fkey"
    FOREIGN KEY ("sent_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL
);

CREATE INDEX "comm_messages_conversation_id_idx"
  ON "comm_messages"("conversation_id");
CREATE INDEX "comm_messages_organization_id_idx"
  ON "comm_messages"("organization_id");
CREATE INDEX "comm_messages_twilio_sid_idx"
  ON "comm_messages"("twilio_message_sid") WHERE "twilio_message_sid" IS NOT NULL;
CREATE INDEX "comm_messages_created_at_idx"
  ON "comm_messages"("conversation_id", "created_at" DESC);
