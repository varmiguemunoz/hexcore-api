import { describe, it, expect, vi } from 'vitest';
import { CreateAppointmentTypeCommand } from '../create-appointment-type.command.js';
import { UpdateAppointmentTypeCommand } from '../update-appointment-type.command.js';
import { DeleteAppointmentTypeCommand } from '../delete-appointment-type.command.js';
import { AppointmentTypeCodeConflictError, AppointmentTypeNotFoundError } from '../../../domain/scheduling.errors.js';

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
    findAppointmentTypeByCode: vi.fn().mockResolvedValue(null),
    findAppointmentTypeById: vi.fn().mockResolvedValue({ id: 1, code: 'CONSULT' }),
    createAppointmentType: vi.fn().mockResolvedValue({ id: 1, code: 'CONSULT' }),
    updateAppointmentType: vi.fn().mockResolvedValue([1]),
    ...overrides
  };
}

describe('Appointment type commands', () => {
  it('creates appointment type through schedulingConfigRepo', async () => {
    const schedulingConfigRepo = makeSchedulingConfigRepo();
    const cmd = new CreateAppointmentTypeCommand({ schedulingConfigRepo });

    const result = await cmd.execute({ organizationId: 10, code: 'CONSULT', name: 'Consultation' });

    expect(schedulingConfigRepo.findAppointmentTypeByCode).toHaveBeenCalledWith('CONSULT', 10);
    expect(schedulingConfigRepo.createAppointmentType).toHaveBeenCalled();
    expect(result.appointmentType.id).toBe(1);
  });

  it('rejects duplicate appointment type code', async () => {
    const cmd = new CreateAppointmentTypeCommand({
      schedulingConfigRepo: makeSchedulingConfigRepo({
        findAppointmentTypeByCode: vi.fn().mockResolvedValue({ id: 9 })
      })
    });

    await expect(cmd.execute({ organizationId: 10, code: 'CONSULT' })).rejects.toBeInstanceOf(
      AppointmentTypeCodeConflictError
    );
  });

  it('updates appointment type through schedulingConfigRepo and logs activity', async () => {
    const schedulingRepo = makeSchedulingRepo();
    const schedulingConfigRepo = makeSchedulingConfigRepo();
    const cmd = new UpdateAppointmentTypeCommand({
      schedulingRepo,
      schedulingConfigRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({
      appointmentTypeId: 1,
      organizationId: 10,
      updatedBy: 20,
      name: 'Follow-up'
    });

    expect(schedulingConfigRepo.findAppointmentTypeById).toHaveBeenCalledWith(1, 10, { transaction: fakeTx });
    expect(schedulingConfigRepo.updateAppointmentType).toHaveBeenCalled();
    expect(schedulingRepo.createActivity).toHaveBeenCalledOnce();
    expect(result.appointmentType.id).toBe(1);
  });

  it('throws when appointment type is missing during update', async () => {
    const cmd = new UpdateAppointmentTypeCommand({
      schedulingRepo: makeSchedulingRepo(),
      schedulingConfigRepo: makeSchedulingConfigRepo({
        findAppointmentTypeById: vi.fn().mockResolvedValue(null)
      }),
      unitOfWork: fakeUnitOfWork
    });

    await expect(
      cmd.execute({
        appointmentTypeId: 777,
        organizationId: 10,
        updatedBy: 20
      })
    ).rejects.toBeInstanceOf(AppointmentTypeNotFoundError);
  });

  it('soft deletes appointment type via schedulingConfigRepo and logs activity', async () => {
    const schedulingRepo = makeSchedulingRepo();
    const schedulingConfigRepo = makeSchedulingConfigRepo();
    const cmd = new DeleteAppointmentTypeCommand({
      schedulingRepo,
      schedulingConfigRepo,
      unitOfWork: fakeUnitOfWork
    });

    const result = await cmd.execute({ appointmentTypeId: 1, organizationId: 10, deletedBy: 20 });

    expect(schedulingConfigRepo.findAppointmentTypeById).toHaveBeenCalledWith(1, 10, { transaction: fakeTx });
    expect(schedulingConfigRepo.updateAppointmentType).toHaveBeenCalled();
    expect(schedulingRepo.createActivity).toHaveBeenCalledOnce();
    expect(result).toEqual({ id: 1, active: false });
  });
});
