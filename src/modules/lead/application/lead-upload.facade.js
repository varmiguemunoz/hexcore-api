import { LeadRepository } from '../infrastructure/lead.repository.js';
import { LeadContactRepository } from '../infrastructure/lead-contact.repository.js';

export function createLeadUploadFacade({ prisma }) {
  const leadRepo = new LeadRepository({ prisma });
  const leadContactRepo = new LeadContactRepository({ prisma });

  return {
    leadRepo,
    leadContactRepo
  };
}
