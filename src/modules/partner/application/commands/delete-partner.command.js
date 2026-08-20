import { PartnerDeleteBlockedError, PartnerNotFoundError } from '../../domain/partner.errors.js';
import { PartnerEvents } from '../../domain/partner.events.js';

export class DeletePartnerCommand {
  constructor({ partnerRepo, caseActivityRepo, unitOfWork, eventBus }) {
    this._repo = partnerRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  #isDeleteBlockedError(error) {
    const pgCode = error?.original?.code || error?.parent?.code;
    if (error?.code === 'PARTNER_DELETE_BLOCKED') return true;
    if (error?.code === 'P2003') return true;
    if (error?.name === 'SequelizeForeignKeyConstraintError') return true;
    if (pgCode === '23503' || pgCode === '25P02') return true;
    const message = String(error?.original?.message || error?.message || '').toLowerCase();
    return message.includes('current transaction is aborted') || message.includes('foreign key');
  }

  async execute({ partnerId, organizationId, deletedBy }) {
    const __eventsToPublish = [];

    try {
      const result = await this._unitOfWork.run(async (transaction) => {
        const opts = { transaction };
        const partner = await this._repo.findPartnerByIdAndOrg(partnerId, organizationId, opts);
        if (!partner) throw new PartnerNotFoundError();

        const deletedCount = await this._repo.softDeletePartner(
          partnerId,
          organizationId,
          { updatedBy: deletedBy },
          opts
        );
        if (!deletedCount?.count) throw new PartnerNotFoundError();

        await this._caseActivityRepo.createActivity(
          {
            organizationId,
            action: 'partner_deleted',
            description: `Partner "${partner.organizationName}" was deleted`,
            entityType: 'partner',
            entityId: partnerId,
            userId: deletedBy
          },
          opts
        );

        __eventsToPublish.push(PartnerEvents.partnerDeleted(partner));
      });

      for (const __event of __eventsToPublish) {
        await this._eventBus.publish(__event);
      }

      return result;
    } catch (error) {
      if (this.#isDeleteBlockedError(error)) {
        throw new PartnerDeleteBlockedError();
      }
      throw error;
    }
  }
}
