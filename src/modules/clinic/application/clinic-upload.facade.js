import { ClinicRepository } from '../infrastructure/clinic.repository.js';

export function createClinicUploadFacade({ prisma }) {
  const clinicRepo = new ClinicRepository({ prisma });

  return {
    clinicRepo
  };
}
