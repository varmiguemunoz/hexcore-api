import { describe, it, expect, vi } from 'vitest';
import { CreateClinicLocationCommand } from '../create-clinic-location.command.js';
import { UpdateClinicLocationCommand } from '../update-clinic-location.command.js';
import { DeleteClinicLocationCommand } from '../delete-clinic-location.command.js';
import { ClinicLocationNotFoundError } from '../../../domain/scheduling.errors.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

function makeSchedulingRepo(overrides = {}) {
  return {
    createActivity: vi.fn().mockResolvedValue({}),
    ...overrides
  };
}

function makeSchedulingConfigRepo(overrides = {}) {
  return {
    createClinicLocation: vi.fn().mockResolvedValue({ id: 1, name: 'Main' }),
    findClinicLocationById: vi.fn().mockResolvedValue({ id: 1, name: 'Main' }),
    updateClinicLocation: vi.fn().mockResolvedValue([1]),
    ...overrides
  };
}

describe('Clinic location commands', () => {
  it('creates clinic location via schedulingConfigRepo', async () => {
    const schedulingConfigRepo = makeSchedulingConfigRepo();
    const cmd = new CreateClinicLocationCommand({ schedulingConfigRepo });

    const result = await cmd.execute({ organizationId: 10, name: 'North' });

    expect(schedulingConfigRepo.createClinicLocation).toHaveBeenCalledWith({ organizationId: 10, name: 'North' });
    expect(result.clinicLocation.id).toBe(1);
  });

  it('updates clinic location and logs activity', async () => {
    const schedulingRepo = makeSchedulingRepo();
    const schedulingConfigRepo = makeSchedulingConfigRepo();
    const cmd = new UpdateClinicLocationCommand({
      schedulingRepo,
      schedulingConfigRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({
      clinicLocationId: 1,
      organizationId: 10,
      updatedBy: 20,
      name: 'Renamed'
    });

    expect(schedulingConfigRepo.findClinicLocationById).toHaveBeenCalledWith(1, 10, { transaction: fakeTx });
    expect(schedulingConfigRepo.updateClinicLocation).toHaveBeenCalled();
    expect(schedulingRepo.createActivity).toHaveBeenCalledOnce();
    expect(result.clinicLocation.id).toBe(1);
  });

  it('throws when updating missing clinic location', async () => {
    const cmd = new UpdateClinicLocationCommand({
      schedulingRepo: makeSchedulingRepo(),
      schedulingConfigRepo: makeSchedulingConfigRepo({
        findClinicLocationById: vi.fn().mockResolvedValue(null)
      }),
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({
        clinicLocationId: 999,
        organizationId: 10,
        updatedBy: 20,
        name: 'Renamed'
      })
    ).rejects.toBeInstanceOf(ClinicLocationNotFoundError);
  });

  it('soft deletes clinic location using schedulingConfigRepo', async () => {
    const schedulingRepo = makeSchedulingRepo();
    const schedulingConfigRepo = makeSchedulingConfigRepo();
    const cmd = new DeleteClinicLocationCommand({
      schedulingRepo,
      schedulingConfigRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({
      clinicLocationId: 1,
      organizationId: 10,
      deletedBy: 20
    });

    expect(schedulingConfigRepo.findClinicLocationById).toHaveBeenCalledWith(1, 10, { transaction: fakeTx });
    expect(schedulingConfigRepo.updateClinicLocation).toHaveBeenCalled();
    expect(schedulingRepo.createActivity).toHaveBeenCalledOnce();
    expect(result).toEqual({ id: 1, active: false });
  });
});
