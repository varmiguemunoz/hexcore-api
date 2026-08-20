-- ╔══════════════════════════════════════════════════════════════════════════════╗
-- ║  PRODUCTION DEPLOY REQUIREMENT — READ BEFORE RUNNING                       ║
-- ║                                                                             ║
-- ║  The DO block below contains CREATE UNIQUE INDEX (without CONCURRENTLY).   ║
-- ║  On a large cases table this holds ACCESS EXCLUSIVE and blocks ALL reads    ║
-- ║  and writes for the duration of the build.                                  ║
-- ║                                                                             ║
-- ║  For production deploys you MUST pre-create the index before this migration ║
-- ║  runs:                                                                      ║
-- ║                                                                             ║
-- ║    CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS                           ║
-- ║      "cases_organization_id_case_number_key"                                ║
-- ║      ON "cases"("organization_id", "case_number");                          ║
-- ║                                                                             ║
-- ║  The DO block is a no-op if the index already exists, so the migration is   ║
-- ║  safe to run after the CONCURRENTLY step completes.                         ║
-- ║  Fresh environments (CI, local) may skip the pre-create step.              ║
-- ╚══════════════════════════════════════════════════════════════════════════════╝

-- Drop global unique constraint on case_number (was cross-org, generated race conditions)
DROP INDEX IF EXISTS "cases_case_number_key";

-- Add per-organisation composite unique constraint.
-- No-op if the index was already pre-created with CONCURRENTLY (see header above).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE indexname = 'cases_organization_id_case_number_key'
  ) THEN
    CREATE UNIQUE INDEX "cases_organization_id_case_number_key" ON "cases"("organization_id", "case_number");
  END IF;
END $$;

-- Backfill: reconcile last_sequence with the highest case number actually written.
-- INSERT … ON CONFLICT ensures rows are created for org/year combos that have
-- cases but no case_sequences entry (data imports, restored backups, seed scripts).
-- GREATEST() guarantees we never move the counter backwards on re-runs.
-- DEPLOY ORDER: run this migration first, then deploy the new code. Running old code
-- after this migration is safe; running new code before this migration causes P2002s
-- that the retry loop will absorb, but sequence numbers may drift.
INSERT INTO "case_sequences" ("organization_id", "year", "last_sequence", "created_at", "updated_at")
SELECT
  c."organization_id",
  SPLIT_PART(c."case_number", '-', 2)::INTEGER AS year,
  MAX(CAST(SPLIT_PART(c."case_number", '-', 3) AS INTEGER)) AS last_sequence,
  NOW(),
  NOW()
FROM "cases" c
WHERE c."case_number" ~ '^CASE-[0-9]{4}-[0-9]+$'
GROUP BY c."organization_id", SPLIT_PART(c."case_number", '-', 2)::INTEGER
ON CONFLICT ("organization_id", "year") DO UPDATE
  SET "last_sequence" = GREATEST("case_sequences"."last_sequence", EXCLUDED."last_sequence"),
      "updated_at" = NOW();
