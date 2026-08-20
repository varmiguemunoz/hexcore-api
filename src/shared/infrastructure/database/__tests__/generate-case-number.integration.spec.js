/**
 * Integration test — requires a live Postgres database.
 *
 * Run with:
 *   RUN_INTEGRATION_TESTS=1 DATABASE_URL=postgresql://... pnpm test
 *
 * Skipped automatically in regular CI (where RUN_INTEGRATION_TESTS is unset).
 *
 * What this tests:
 *   - The atomic INSERT … ON CONFLICT DO UPDATE RETURNING SQL used by
 *     generateCaseNumber() is truly race-free: 50 concurrent callers for the
 *     same org/year all receive distinct sequence numbers with zero collisions.
 *   - The sequence auto-creates a row for a new (org, year) pair without a
 *     pre-existing case_sequences entry.
 */

import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import pg from 'pg';

const RUN = !!process.env.RUN_INTEGRATION_TESTS;

// ---------------------------------------------------------------------------
// Thin helper that mirrors the exact SQL in generate-case-number.js but uses
// node-postgres directly so we don't need a full Prisma client in the test.
// ---------------------------------------------------------------------------
async function generateCaseNumber(pool, organizationId) {
  const year = new Date().getFullYear();
  const res = await pool.query(
    `INSERT INTO "case_sequences" ("organization_id", "year", "last_sequence", "created_at", "updated_at")
     VALUES ($1, $2, 1, NOW(), NOW())
     ON CONFLICT ("organization_id", "year") DO UPDATE
       SET "last_sequence" = "case_sequences"."last_sequence" + 1,
           "updated_at" = NOW()
     RETURNING "last_sequence"`,
    [organizationId, year]
  );
  const sequence = Number(res.rows[0].last_sequence);
  return `CASE-${year}-${String(sequence).padStart(4, '0')}`;
}

describe.skipIf(!RUN)('generateCaseNumber — concurrent integration', () => {
  let pool;
  // Use a high org ID that is unlikely to collide with real data.
  const TEST_ORG_ID = 999_999;

  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 60 });
    // Clean any leftover sequence from a previous run so the test is idempotent.
    await pool.query('DELETE FROM "case_sequences" WHERE "organization_id" = $1', [TEST_ORG_ID]);
  });

  afterAll(async () => {
    // Clean up the test row so repeated runs start fresh.
    await pool.query('DELETE FROM "case_sequences" WHERE "organization_id" = $1', [TEST_ORG_ID]);
    await pool.end();
  });

  it('50 concurrent calls produce 50 distinct case numbers with no collisions', async () => {
    const CONCURRENCY = 50;

    const results = await Promise.all(Array.from({ length: CONCURRENCY }, () => generateCaseNumber(pool, TEST_ORG_ID)));

    // All calls must succeed (no rejections — Promise.all would throw on first failure).
    expect(results).toHaveLength(CONCURRENCY);

    // All case numbers must be distinct.
    const unique = new Set(results);
    expect(unique.size).toBe(CONCURRENCY);

    // All case numbers must match the expected format: CASE-YYYY-NNNN
    const year = new Date().getFullYear();
    for (const caseNumber of results) {
      expect(caseNumber).toMatch(new RegExp(`^CASE-${year}-\\d{4,}$`));
    }

    // The DB sequence counter must reflect exactly CONCURRENCY increments.
    const { rows } = await pool.query(
      'SELECT "last_sequence" FROM "case_sequences" WHERE "organization_id" = $1 AND "year" = $2',
      [TEST_ORG_ID, year]
    );
    expect(Number(rows[0].last_sequence)).toBe(CONCURRENCY);
  });

  it('second wave of 50 concurrent calls continues from where the first left off', async () => {
    const CONCURRENCY = 50;

    const results = await Promise.all(Array.from({ length: CONCURRENCY }, () => generateCaseNumber(pool, TEST_ORG_ID)));

    const unique = new Set(results);
    expect(unique.size).toBe(CONCURRENCY);

    // Sequence must now be at 100 (50 from first test + 50 from this one).
    const year = new Date().getFullYear();
    const { rows } = await pool.query(
      'SELECT "last_sequence" FROM "case_sequences" WHERE "organization_id" = $1 AND "year" = $2',
      [TEST_ORG_ID, year]
    );
    expect(Number(rows[0].last_sequence)).toBe(CONCURRENCY * 2);
  });
});
