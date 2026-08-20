-- Migration: unify conversations per contact
-- One conversation per (organization_id, contact_id) — channel moves to comm_messages only.

-- Step 1: Reassign all messages from duplicate conversations to the survivor (lowest id per group)
WITH survivors AS (
  SELECT MIN(id) AS id, organization_id, contact_id
  FROM comm_conversations
  GROUP BY organization_id, contact_id
),
duplicates AS (
  SELECT c.id AS dup_id, s.id AS survivor_id
  FROM comm_conversations c
  JOIN survivors s ON c.organization_id = s.organization_id AND c.contact_id = s.contact_id
  WHERE c.id != s.id
)
UPDATE comm_messages m
SET conversation_id = d.survivor_id
FROM duplicates d
WHERE m.conversation_id = d.dup_id;

-- Step 2: Update survivor metadata to reflect all merged conversations
WITH survivors AS (
  SELECT MIN(id) AS survivor_id, organization_id, contact_id
  FROM comm_conversations
  GROUP BY organization_id, contact_id
),
agg AS (
  SELECT
    s.survivor_id,
    MAX(c.last_message_at) AS max_last_message_at,
    SUM(c.unread_count) AS total_unread
  FROM survivors s
  JOIN comm_conversations c ON c.organization_id = s.organization_id AND c.contact_id = s.contact_id
  GROUP BY s.survivor_id
)
UPDATE comm_conversations conv
SET
  last_message_at = agg.max_last_message_at,
  unread_count    = agg.total_unread
FROM agg
WHERE conv.id = agg.survivor_id;

-- Step 3: Delete duplicate conversations (anything not the survivor)
DELETE FROM comm_conversations
WHERE id NOT IN (
  SELECT MIN(id) FROM comm_conversations GROUP BY organization_id, contact_id
);

-- Step 4: Drop the old unique constraint
ALTER TABLE comm_conversations
  DROP CONSTRAINT IF EXISTS comm_conversations_organization_id_contact_id_channel_key;

-- Step 5: Drop the channel column
ALTER TABLE comm_conversations DROP COLUMN IF EXISTS channel;

-- Step 6: Add the new unique constraint
ALTER TABLE comm_conversations
  ADD CONSTRAINT comm_conversations_organization_id_contact_id_key
  UNIQUE (organization_id, contact_id);
