export class CreateClinicLocationCommand {
  constructor({ schedulingConfigRepo }) {
    this._schedulingConfigRepo = schedulingConfigRepo;
  }

  async execute({ organizationId, ...data }) {
    const clinicLocation = await this._schedulingConfigRepo.createClinicLocation({
      ...data,
      organizationId
    });

    return { clinicLocation };
  }
}
