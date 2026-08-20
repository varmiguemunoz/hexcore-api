import { CaseRepository } from '../infrastructure/case.repository.js';
import { CaseWriteSupportRepository } from '../infrastructure/case-write-support.repository.js';

export function createCaseUploadFacade({ prisma }) {
  const caseRepo = new CaseRepository({ prisma });
  const caseWriteSupportRepo = new CaseWriteSupportRepository({ prisma });

  return {
    caseRepo,
    caseWriteSupportRepo
  };
}
