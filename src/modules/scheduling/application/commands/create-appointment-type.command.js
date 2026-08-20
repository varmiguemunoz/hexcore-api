import { AppointmentTypeCodeConflictError } from '../../domain/scheduling.errors.js';
import { parseDuration } from '../../domain/scheduling.utils.js';

export class CreateAppointmentTypeCommand {
  constructor({ schedulingConfigRepo }) {
    this._schedulingConfigRepo = schedulingConfigRepo;
  }

  async execute({
    organizationId,
    createdBy,
    code,
    name,
    duration,
    color,
    description,
    price,
    requiresReferral,
    active
  }) {
    const resolvedName = name || code;

    const appointmentTypeExists = await this._schedulingConfigRepo.findAppointmentTypeByCode(code, organizationId);
    if (appointmentTypeExists) throw new AppointmentTypeCodeConflictError();

    const appointmentType = await this._schedulingConfigRepo.createAppointmentType({
      code,
      name: resolvedName,
      duration: parseDuration(duration),
      color: color || '#4ECDC4',
      ...(description != null && { description }),
      ...(price != null && { price }),
      ...(requiresReferral != null && { requiresReferral }),
      ...(active != null && { active }),
      organizationId,
      createdBy
    });

    return { appointmentType };
  }
}
