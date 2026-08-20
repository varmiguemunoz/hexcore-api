import { PartnerRepository } from '../infrastructure/partner.repository.js';

export function createPartnerUploadFacade({ prisma }) {
  const partnerRepo = new PartnerRepository({ prisma });

  return {
    partnerRepo
  };
}
