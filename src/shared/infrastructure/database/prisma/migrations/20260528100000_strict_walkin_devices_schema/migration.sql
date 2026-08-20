-- Strict-mode schema alignment for walkin_devices per tech design doc.
-- Drops columns not present in the design (pairing-code flow removed) and
-- promotes token_hash to NOT NULL to match the spec.

-- DropIndex
DROP INDEX IF EXISTS "walkin_devices_pairing_code_key";

-- DropColumns
ALTER TABLE "walkin_devices"
    DROP COLUMN IF EXISTS "pairing_code",
    DROP COLUMN IF EXISTS "pairing_code_expires_at",
    DROP COLUMN IF EXISTS "paired_at",
    DROP COLUMN IF EXISTS "revoked_by",
    DROP COLUMN IF EXISTS "created_by";

-- Backfill any existing NULL token_hash rows by revoking them (safe default).
UPDATE "walkin_devices" SET "revoked_at" = NOW() WHERE "token_hash" IS NULL AND "revoked_at" IS NULL;
DELETE FROM "walkin_devices" WHERE "token_hash" IS NULL;

-- AlterColumn token_hash NOT NULL
ALTER TABLE "walkin_devices" ALTER COLUMN "token_hash" SET NOT NULL;
