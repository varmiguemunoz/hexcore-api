import { ClinicNotFoundError } from '../../domain/clinic.errors.js';

export class GetClinicByIdQuery {
  constructor({ clinicRepo }) {
    this._clinicRepo = clinicRepo;
  }

  async execute({ clinicId, organizationId }) {
    const clinic = await this._clinicRepo.findClinicHierarchyById({ clinicId, organizationId });

    if (!clinic) {
      throw new ClinicNotFoundError();
    }

    return { clinic };
  }
}
