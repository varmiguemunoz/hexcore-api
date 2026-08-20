import { CaseNotFoundError } from '../../domain/case.errors.js';
import { CaseEvents } from '../../domain/case.events.js';
import { Case } from '../../domain/entities/case.entity.js';
import { toNumberOrNull } from '../../../../shared/utils/utils.js';

const FINANCIAL_FIELDS = new Set([
  'totalAmountBilled',
  'amountAgreed',
  'amountPaid',
  'outstandingBalance',
  'settlementDate',
  'lienLopType',
  'lienStatus',
  'legalNotes',
  'expectedSettlement',
  'paymentStatus',
  'expectedPayment',
  'paymentReceived',
  'paymentDate',
  'paymentNotes',
  'attorneyContact',
  'referralStatus',
  'referralAgreement'
]);

const DECIMAL_FIELDS = new Set([
  'totalAmountBilled',
  'amountAgreed',
  'amountPaid',
  'outstandingBalance',
  'expectedSettlement',
  'expectedPayment',
  'paymentReceived'
]);

export class UpdateCaseFinancialCommand {
  constructor({ caseRepo, caseActivityRepo, unitOfWork, eventBus }) {
    this._caseRepo = caseRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ caseId, organizationId, updatedBy, ...incoming }) {
    const __eventsToPublish = [];

    const normalized = Case.normalizeFieldAliases(incoming);
    const financialData = {};
    for (const [key, value] of Object.entries(normalized)) {
      if (FINANCIAL_FIELDS.has(key)) {
        if (DECIMAL_FIELDS.has(key)) {
          financialData[key] = toNumberOrNull(value);
        } else {
          financialData[key] = value === '' ? null : value;
        }
      }
    }

    for (const f of ['settlementDate', 'paymentDate']) {
      if (financialData[f]) financialData[f] = new Date(financialData[f]);
    }

    financialData.updatedBy = updatedBy;

    const result = await this._unitOfWork.run(async (transaction) => {
      const caseItem = await this._caseRepo.findCaseById({ caseId, organizationId }, { transaction });
      if (!caseItem) throw new CaseNotFoundError();

      await this._caseRepo.updateCaseFinancial(financialData, {
        where: { id: caseId, organizationId },
        transaction
      });

      await this._caseActivityRepo.createActivity(
        {
          organizationId,
          action: 'case_financial_updated',
          description: `Financial information of case ${caseItem.caseNumber} was updated`,
          entityType: 'case',
          entityId: caseId,
          userId: updatedBy,
          metadata: { updatedFields: Object.keys(financialData).filter((k) => k !== 'updatedBy') }
        },
        { transaction }
      );

      const updated = await this._caseRepo.findCaseFinancial({ caseId, organizationId }, { transaction });

      __eventsToPublish.push(CaseEvents.caseFinancialUpdated(caseId, organizationId));

      return { case: updated };
    });

    for (const __event of __eventsToPublish) {
      await this._eventBus.publish(__event);
    }

    return result;
  }
}
