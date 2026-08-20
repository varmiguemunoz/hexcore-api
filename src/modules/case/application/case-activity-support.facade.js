import { CaseActivityRepository } from '../infrastructure/case-activity.repository.js';

export function createCaseActivitySupportFacade({ prisma }) {
  const caseActivityRepo = new CaseActivityRepository({ prisma });

  return {
    caseActivityRepo
  };
}
