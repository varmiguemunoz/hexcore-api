import { GetClinicByIdQuery } from './commands/get-clinic-by-id.query.js';
import { ClinicRepository } from '../infrastructure/clinic.repository.js';

export function createClinicReadFacade({ prisma }) {
  const clinicRepo = new ClinicRepository({ prisma });
  const getClinicByIdQuery = new GetClinicByIdQuery({ clinicRepo });

  return {
    getClinicByIdQuery
  };
}
