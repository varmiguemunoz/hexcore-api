import { describe, it, expect, vi } from 'vitest';
import { CreateProvidersCommand } from '../create-providers.command.js';
import { UpdateProvidersCommand } from '../update-providers.command.js';
import { ClinicLocationNotFoundError } from '../../../domain/scheduling.errors.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

function makeSchedulingRepo(overrides = {}) {
  return {
    createProvider: vi.fn().mockResolvedValue({ id: 3 }),
    findProviderByIdWithLocation: vi.fn().mockResolvedValue({ id: 3, clinicLocation: { id: 9 } }),
    findProviderById: vi.fn().mockResolvedValue({ id: 3, name: 'Dr. Who' }),
    updateProvider: vi.fn().mockResolvedValue([1]),
    createActivity: vi.fn().mockResolvedValue({}),
    ...overrides
  };
}

function makeSchedulingConfigRepo(overrides = {}) {
  return {
    findClinicLocationById: vi.fn().mockResolvedValue({ id: 9 }),
    ...overrides
  };
}

describe('Provider commands', () => {
  it('create provider validates clinic location via schedulingConfigRepo', async () => {
    const cmd = new CreateProvidersCommand({
      schedulingRepo: makeSchedulingRepo(),
      schedulingConfigRepo: makeSchedulingConfigRepo({
        findClinicLocationById: vi.fn().mockResolvedValue(null)
      })
    });

    await expect(
      cmd.execute({
        organizationId: 10,
        clinicLocationId: 999,
        name: 'Dr. New'
      })
    ).rejects.toBeInstanceOf(ClinicLocationNotFoundError);
  });

  it('create provider succeeds with valid clinic location', async () => {
    const schedulingRepo = makeSchedulingRepo();
    const schedulingConfigRepo = makeSchedulingConfigRepo();
    const cmd = new CreateProvidersCommand({ schedulingRepo, schedulingConfigRepo });

    const result = await cmd.execute({
      organizationId: 10,
      clinicLocationId: 9,
      name: 'Dr. New'
    });

    expect(schedulingConfigRepo.findClinicLocationById).toHaveBeenCalledWith(9, 10);
    expect(schedulingRepo.createProvider).toHaveBeenCalledOnce();
    expect(result.provider.id).toBe(3);
  });

  it('update provider validates clinic location via schedulingConfigRepo', async () => {
    const cmd = new UpdateProvidersCommand({
      schedulingRepo: makeSchedulingRepo(),
      schedulingConfigRepo: makeSchedulingConfigRepo({
        findClinicLocationById: vi.fn().mockResolvedValue(null)
      }),
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({
        providerId: 3,
        organizationId: 10,
        updatedBy: 20,
        clinicLocationId: 999
      })
    ).rejects.toBeInstanceOf(ClinicLocationNotFoundError);
  });

  it('update provider succeeds with valid clinic location', async () => {
    const schedulingRepo = makeSchedulingRepo();
    const schedulingConfigRepo = makeSchedulingConfigRepo();
    const cmd = new UpdateProvidersCommand({
      schedulingRepo,
      schedulingConfigRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({
      providerId: 3,
      organizationId: 10,
      updatedBy: 20,
      clinicLocationId: 9,
      name: 'Dr. Better'
    });

    expect(schedulingConfigRepo.findClinicLocationById).toHaveBeenCalledWith(9, 10, { transaction: fakeTx });
    expect(schedulingRepo.updateProvider).toHaveBeenCalledOnce();
    expect(schedulingRepo.createActivity).toHaveBeenCalledOnce();
    expect(result.provider.id).toBe(3);
  });
});
