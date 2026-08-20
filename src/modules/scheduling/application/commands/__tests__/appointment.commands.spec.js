import { describe, it, expect, vi } from 'vitest';
import { CreateAppointmentCommand } from '../create-appointment.command.js';
import { UpdateAppointmentCommand } from '../update-appointment.command.js';
import { RescheduleAppointmentCommand } from '../reschedule-appointment.command.js';
import { DeleteAppointmentCommand } from '../delete-appointment.command.js';
import {
  AppointmentTypeNotFoundError,
  ClinicLocationNotFoundError,
  AppointmentAlreadyCancelledError
} from '../../../domain/scheduling.errors.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };
const fakeEventBus = { publish: vi.fn().mockResolvedValue(undefined) };

function makeSchedulingRepo(overrides = {}) {
  return {
    findProviderById: vi.fn().mockResolvedValue({ id: 3, name: 'Dr. House' }),
    findConflict: vi.fn().mockResolvedValue(null),
    createAppointment: vi.fn().mockResolvedValue({ id: 40, patientId: 50, title: 'Visit', date: '2026-05-05' }),
    findPatientById: vi.fn().mockResolvedValue({ id: 50, email: 'patient@example.com' }),
    createActivity: vi.fn().mockResolvedValue({}),
    findAppointmentById: vi.fn().mockResolvedValue({ id: 40 }),
    updateAppointment: vi.fn().mockResolvedValue([1]),
    ...overrides
  };
}

function makeSchedulingConfigRepo(overrides = {}) {
  return {
    findAppointmentTypeById: vi.fn().mockResolvedValue({ id: 7, code: 'CONSULT' }),
    findClinicLocationById: vi.fn().mockResolvedValue({ id: 9, name: 'HQ' }),
    ...overrides
  };
}

describe('Appointment commands', () => {
  it('create appointment validates appointmentType using schedulingConfigRepo', async () => {
    const cmd = new CreateAppointmentCommand({
      schedulingRepo: makeSchedulingRepo(),
      schedulingConfigRepo: makeSchedulingConfigRepo({
        findAppointmentTypeById: vi.fn().mockResolvedValue(null)
      }),
      unitOfWork: fakeUnitOfWork,
      eventBus: fakeEventBus
    });

    await expect(
      cmd.execute({
        organizationId: 10,
        createdBy: 20,
        providerId: 3,
        appointmentType: 999,
        date: '2026-05-05',
        startTime: '09:00',
        endTime: '10:00'
      })
    ).rejects.toBeInstanceOf(AppointmentTypeNotFoundError);
  });

  it('create appointment validates clinicLocation using schedulingConfigRepo', async () => {
    const cmd = new CreateAppointmentCommand({
      schedulingRepo: makeSchedulingRepo(),
      schedulingConfigRepo: makeSchedulingConfigRepo({
        findClinicLocationById: vi.fn().mockResolvedValue(null)
      }),
      unitOfWork: fakeUnitOfWork,
      eventBus: fakeEventBus
    });

    await expect(
      cmd.execute({
        organizationId: 10,
        createdBy: 20,
        providerId: 3,
        appointmentType: 7,
        clinicLocationId: 999,
        date: '2026-05-05',
        startTime: '09:00',
        endTime: '10:00'
      })
    ).rejects.toBeInstanceOf(ClinicLocationNotFoundError);
  });

  it('create appointment succeeds when config references are valid', async () => {
    const schedulingRepo = makeSchedulingRepo();
    const schedulingConfigRepo = makeSchedulingConfigRepo();
    const cmd = new CreateAppointmentCommand({
      schedulingRepo,
      schedulingConfigRepo,
      unitOfWork: fakeUnitOfWork,
      eventBus: fakeEventBus
    });

    const result = await cmd.execute({
      organizationId: 10,
      createdBy: 20,
      providerId: 3,
      appointmentType: 7,
      clinicLocationId: 9,
      date: '2026-05-05',
      startTime: '09:00',
      endTime: '10:00'
    });

    expect(schedulingConfigRepo.findAppointmentTypeById).toHaveBeenCalledWith(7, 10, { transaction: fakeTx });
    expect(schedulingConfigRepo.findClinicLocationById).toHaveBeenCalledWith(9, 10, { transaction: fakeTx });
    expect(schedulingRepo.createAppointment).toHaveBeenCalledOnce();
    expect(result.appointment.id).toBe(40);
  });

  it('update appointment validates appointmentType using schedulingConfigRepo', async () => {
    const cmd = new UpdateAppointmentCommand({
      schedulingRepo: makeSchedulingRepo(),
      schedulingConfigRepo: makeSchedulingConfigRepo({
        findAppointmentTypeById: vi.fn().mockResolvedValue(null)
      }),
      unitOfWork: fakeUnitOfWork,
      eventBus: fakeEventBus
    });

    await expect(
      cmd.execute({
        appointmentId: 40,
        organizationId: 10,
        updatedBy: 20,
        appointmentType: 123
      })
    ).rejects.toBeInstanceOf(AppointmentTypeNotFoundError);
  });

  it('update appointment validates clinicLocation using schedulingConfigRepo', async () => {
    const cmd = new UpdateAppointmentCommand({
      schedulingRepo: makeSchedulingRepo(),
      schedulingConfigRepo: makeSchedulingConfigRepo({
        findClinicLocationById: vi.fn().mockResolvedValue(null)
      }),
      unitOfWork: fakeUnitOfWork,
      eventBus: fakeEventBus
    });

    await expect(
      cmd.execute({
        appointmentId: 40,
        organizationId: 10,
        updatedBy: 20,
        clinicLocationId: 123
      })
    ).rejects.toBeInstanceOf(ClinicLocationNotFoundError);
  });

  it('update appointment succeeds with valid config references', async () => {
    const schedulingRepo = makeSchedulingRepo({
      findAppointmentById: vi
        .fn()
        .mockResolvedValueOnce({ id: 40, title: 'Visit' })
        .mockResolvedValueOnce({ id: 40, title: 'Visit', appointmentTypeId: 7 })
    });
    const schedulingConfigRepo = makeSchedulingConfigRepo();
    const cmd = new UpdateAppointmentCommand({
      schedulingRepo,
      schedulingConfigRepo,
      unitOfWork: fakeUnitOfWork,
      eventBus: fakeEventBus
    });

    const result = await cmd.execute({
      appointmentId: 40,
      organizationId: 10,
      updatedBy: 20,
      appointmentType: 7,
      clinicLocationId: 9
    });

    expect(schedulingConfigRepo.findAppointmentTypeById).toHaveBeenCalledWith(7, 10, { transaction: fakeTx });
    expect(schedulingConfigRepo.findClinicLocationById).toHaveBeenCalledWith(9, 10, { transaction: fakeTx });
    expect(schedulingRepo.updateAppointment).toHaveBeenCalledOnce();
    expect(result.appointment.id).toBe(40);
  });

  it('reschedule appointment publishes previous/new schedule, title and patientName in the event meta', async () => {
    const schedulingRepo = makeSchedulingRepo({
      findAppointmentById: vi.fn().mockResolvedValue({
        id: 40,
        providerId: 3,
        title: 'Follow-up Visit',
        appointmentDate: '2026-05-05',
        startTime: '09:00',
        endTime: '10:00',
        provider: { id: 3, name: 'House' },
        patient: { id: 50, firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }
      })
    });
    const eventBus = { publish: vi.fn().mockResolvedValue(undefined) };
    const cmd = new RescheduleAppointmentCommand({ schedulingRepo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({
      appointmentId: 40,
      organizationId: 10,
      date: '2026-05-10',
      startTime: '11:00',
      endTime: '12:00',
      durationMinutes: 60,
      updatedBy: 20
    });

    expect(eventBus.publish).toHaveBeenCalledWith({
      name: 'appointment.rescheduled',
      payload: {
        appointmentId: 40,
        organizationId: 10,
        title: 'Follow-up Visit',
        previousDate: '2026-05-05',
        previousStart: '09:00',
        previousEnd: '10:00',
        newDate: '2026-05-10',
        newStartTime: '11:00',
        newEndTime: '12:00',
        providerName: 'House',
        patientName: 'Jane Doe',
        recipientEmail: 'jane@example.com'
      }
    });
  });

  it('reschedule appointment rejects an invalid time range', async () => {
    const cmd = new RescheduleAppointmentCommand({
      schedulingRepo: makeSchedulingRepo(),
      unitOfWork: fakeUnitOfWork,
      eventBus: fakeEventBus
    });

    await expect(
      cmd.execute({
        appointmentId: 40,
        organizationId: 10,
        date: '2026-05-10',
        startTime: '12:00',
        endTime: '11:00',
        updatedBy: 20
      })
    ).rejects.toThrow();
  });

  it('delete (cancel) appointment publishes title, date, patientName and recipientEmail in the event meta', async () => {
    const schedulingRepo = makeSchedulingRepo({
      findAppointmentById: vi.fn().mockResolvedValue({
        id: 40,
        status: 'scheduled',
        title: 'Follow-up Visit',
        appointmentDate: '2026-05-05',
        patient: { id: 50, firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }
      })
    });
    const eventBus = { publish: vi.fn().mockResolvedValue(undefined) };
    const cmd = new DeleteAppointmentCommand({ schedulingRepo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({ appointmentId: 40, organizationId: 10, deletedBy: 20 });

    expect(eventBus.publish).toHaveBeenCalledWith({
      name: 'appointment.cancelled',
      payload: {
        appointmentId: 40,
        organizationId: 10,
        title: 'Follow-up Visit',
        date: '2026-05-05',
        patientName: 'Jane Doe',
        recipientEmail: 'jane@example.com'
      }
    });
  });

  it('delete (cancel) appointment rejects an already-cancelled appointment', async () => {
    const schedulingRepo = makeSchedulingRepo({
      findAppointmentById: vi.fn().mockResolvedValue({ id: 40, status: 'cancelled' })
    });
    const cmd = new DeleteAppointmentCommand({ schedulingRepo, unitOfWork: fakeUnitOfWork, eventBus: fakeEventBus });

    await expect(cmd.execute({ appointmentId: 40, organizationId: 10, deletedBy: 20 })).rejects.toBeInstanceOf(
      AppointmentAlreadyCancelledError
    );
  });
});
