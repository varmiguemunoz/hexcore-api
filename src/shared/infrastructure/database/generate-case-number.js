// Sequence numbers are consumed outside the caller's transaction so the
// case_sequences row lock is released before the larger write begins.
// Failures after this call (including P2002 retries) permanently burn a
// sequence slot — gaps are intentional and acceptable.
export async function generateCaseNumber(prisma, organizationId) {
  const year = new Date().getFullYear();
  const rows = await prisma.$queryRaw`
    INSERT INTO "case_sequences" ("organization_id", "year", "last_sequence", "created_at", "updated_at")
    VALUES (${organizationId}, ${year}, 1, NOW(), NOW())
    ON CONFLICT ("organization_id", "year") DO UPDATE
      SET "last_sequence" = "case_sequences"."last_sequence" + 1,
          "updated_at" = NOW()
    RETURNING "last_sequence"
  `;
  if (!rows?.[0]?.last_sequence) {
    throw new Error(`generateCaseNumber: unexpected empty result for organizationId=${organizationId}`);
  }
  const sequence = Number(rows[0].last_sequence);
  return `CASE-${year}-${String(sequence).padStart(4, '0')}`;
}
