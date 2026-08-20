export class CheckConflictCommand {
  constructor({ schedulingRepo }) {
    this._schedulingRepo = schedulingRepo;
  }

  async execute({ organizationId, providerId, date, startTime, endTime, excludeId = null }) {
    const conflict = await this._schedulingRepo.findConflict({
      organizationId,
      providerId,
      date,
      startTime,
      endTime,
      excludeId
    });
    return {
      hasConflict: !!conflict,
      conflict: conflict
        ? {
            id: conflict.id,
            appointmentDate: conflict.appointmentDate,
            startTime: conflict.startTime,
            endTime: conflict.endTime
          }
        : null
    };
  }
}
