import { GetCaseHierarchyQuery } from './commands/get-case-hierarchy.query.js';
import { CaseRepository } from '../infrastructure/case.repository.js';
import { CaseActivityRepository } from '../infrastructure/case-activity.repository.js';

export function createCaseReadFacade({ prisma }) {
  const caseRepo = new CaseRepository({ prisma });
  const caseActivityRepo = new CaseActivityRepository({ prisma });

  const getCaseHierarchyQuery = new GetCaseHierarchyQuery({
    caseRepo,
    caseActivityRepo
  });

  return {
    getCaseHierarchyQuery
  };
}
