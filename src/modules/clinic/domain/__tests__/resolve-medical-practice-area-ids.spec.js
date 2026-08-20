import { describe, it, expect, vi } from 'vitest';
import { resolveMedicalPracticeAreaIds } from '../resolve-medical-practice-area-ids.js';
import { InvalidMedicalPracticeAreaIdsError } from '../clinic.errors.js';

function mockPrisma({ byId = [], byCode = [] } = {}) {
  return {
    medicalPracticeArea: {
      findMany: vi.fn(({ where }) => {
        if (where.id) {
          return Promise.resolve(byId.filter((r) => where.id.in.includes(r.id)));
        }
        if (where.code) {
          return Promise.resolve(byCode.filter((r) => where.code.in.includes(r.code)));
        }
        return Promise.resolve([]);
      })
    }
  };
}

describe('resolveMedicalPracticeAreaIds', () => {
  it('returns catalog ids when they exist in DB', async () => {
    const prisma = mockPrisma({
      byId: [
        { id: 1001, code: 'emergency_room_hospital' },
        { id: 1002, code: 'primary_care_doctor' }
      ]
    });
    const ids = await resolveMedicalPracticeAreaIds(prisma, [1001, 1002]);
    expect(ids.sort()).toEqual([1001, 1002]);
  });

  it('falls back to code when id exists but code does not match catalog', async () => {
    const prisma = mockPrisma({
      byId: [{ id: 1003, code: 'wrong_code' }],
      byCode: [{ id: 3, code: 'physical_therapy' }]
    });
    const ids = await resolveMedicalPracticeAreaIds(prisma, [1003]);
    expect(ids).toEqual([3]);
  });

  it('maps catalog id to legacy DB id by code', async () => {
    const prisma = mockPrisma({
      byId: [],
      byCode: [
        { id: 3, code: 'physical_therapy' },
        { id: 4, code: 'chiropractic' }
      ]
    });
    const ids = await resolveMedicalPracticeAreaIds(prisma, [1003, 1004]);
    expect(ids.sort()).toEqual([3, 4]);
  });

  it('throws for unknown ids', async () => {
    const prisma = mockPrisma({ byId: [], byCode: [] });
    await expect(resolveMedicalPracticeAreaIds(prisma, [9999])).rejects.toBeInstanceOf(
      InvalidMedicalPracticeAreaIdsError
    );
  });
});
