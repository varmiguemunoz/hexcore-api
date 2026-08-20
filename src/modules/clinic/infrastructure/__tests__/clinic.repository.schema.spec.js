import { describe, expect, it, vi } from 'vitest';
import { ClinicRepository } from '../clinic.repository.js';

describe('ClinicRepository schema contract', () => {
  it('lists clinics through deletedAt and schema relations, not legacy active/practiceAreas fields', async () => {
    const prisma = {
      clinic: {
        count: vi.fn().mockResolvedValue(0),
        findMany: vi.fn().mockResolvedValue([])
      }
    };
    const repo = new ClinicRepository({ prisma });

    await repo.findClinics({ organizationId: 10, page: 1, limit: 20, sortBy: 'createdAt', sortOrder: 'desc' });

    expect(prisma.clinic.count).toHaveBeenCalledWith({ where: { organizationId: 10, deletedAt: null } });
    const findArgs = prisma.clinic.findMany.mock.calls[0][0];
    expect(findArgs.where).toEqual({ organizationId: 10, deletedAt: null });
    expect(findArgs.where).not.toHaveProperty('active');
    expect(findArgs.include).toHaveProperty('medicalPracticeAreas');
    expect(findArgs.include).not.toHaveProperty('practiceAreas');
  });

  it('soft deletes clinics with deletedAt instead of deleting rows or toggling active', async () => {
    const prisma = {
      clinic: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 })
      }
    };
    const repo = new ClinicRepository({ prisma });

    await repo.deleteClinic({ clinicId: 1, organizationId: 10, deletedBy: 99 });

    const args = prisma.clinic.updateMany.mock.calls[0][0];
    expect(args.where).toEqual({ id: 1, organizationId: 10, deletedAt: null });
    expect(args.data.deletedAt).toBeInstanceOf(Date);
    expect(args.data.updatedBy).toBe(99);
    expect(args.data).not.toHaveProperty('active');
  });
});
