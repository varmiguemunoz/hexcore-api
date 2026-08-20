import { CLINIC_MEDICAL_PRACTICE_AREA_CATALOG } from '../../../shared/constants/clinic-medical-practice-areas.catalog.js';
import { InvalidMedicalPracticeAreaIdsError } from './clinic.errors.js';

const catalogById = new Map(CLINIC_MEDICAL_PRACTICE_AREA_CATALOG.map((c) => [c.id, c]));

/**
 * Maps FE catalog ids (1001–1013) to actual `medical_practice_areas.id` in DB.
 * Legacy seeds used auto-increment ids for the same `code` values.
 */
export async function resolveMedicalPracticeAreaIds(prisma, requestedIds) {
  const normalized = [...new Set((requestedIds || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (normalized.length === 0) return [];

  const existingById = await prisma.medicalPracticeArea.findMany({
    where: { id: { in: normalized }, active: true },
    select: { id: true, code: true }
  });
  const idSet = new Set(
    existingById
      .filter((row) => {
        const catalog = catalogById.get(row.id);
        return !catalog || catalog.code === row.code;
      })
      .map((row) => row.id)
  );

  const unresolved = normalized.filter((id) => !idSet.has(id));
  if (unresolved.length === 0) return [...idSet];

  const codes = unresolved.map((id) => catalogById.get(id)?.code).filter(Boolean);
  const byCode =
    codes.length > 0
      ? await prisma.medicalPracticeArea.findMany({
          where: { code: { in: codes }, active: true },
          select: { id: true, code: true }
        })
      : [];
  const codeToDbId = new Map(byCode.map((r) => [r.code, r.id]));

  const invalid = [];
  for (const requestedId of unresolved) {
    const catalog = catalogById.get(requestedId);
    if (!catalog) {
      invalid.push(requestedId);
      continue;
    }
    const dbId = codeToDbId.get(catalog.code);
    if (dbId) {
      idSet.add(dbId);
    } else {
      invalid.push(requestedId);
    }
  }

  if (invalid.length > 0) {
    throw new InvalidMedicalPracticeAreaIdsError(invalid);
  }

  return [...idSet];
}
