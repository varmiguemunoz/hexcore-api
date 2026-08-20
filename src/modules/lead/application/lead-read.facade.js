import { GetLeadHierarchyByIdQuery } from './commands/get-lead-hierarchy-by-id.query.js';
import { LeadRepository } from '../infrastructure/lead.repository.js';

export function createLeadReadFacade({ prisma }) {
  const leadRepo = new LeadRepository({ prisma });
  const getLeadHierarchyByIdQuery = new GetLeadHierarchyByIdQuery({ leadRepo });

  return {
    getLeadHierarchyByIdQuery
  };
}
