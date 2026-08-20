import { AppError } from '../../../../shared/errors/app.error.js';
import { PartnerDeleteBlockedError, PartnerNotFoundError } from '../../domain/partner.errors.js';
import { PartnerEvents } from '../../domain/partner.events.js';

export class BulkDeletePartnerCommand {
  constructor({ partnerRepo, caseActivityRepo, unitOfWork, eventBus }) {
    this._repo = partnerRepo;
    this._caseActivityRepo = caseActivityRepo;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  #isDeleteBlockedError(error) {
    const pgCode = error?.original?.code || error?.parent?.code;

    if (error instanceof PartnerDeleteBlockedError || error?.code === 'PARTNER_DELETE_BLOCKED') return true;
    if (error?.code === 'P2003') return true; // Prisma FK constraint violation
    if (error?.name === 'SequelizeForeignKeyConstraintError') return true; // legacy guard
    if (pgCode === '23503' || pgCode === '25P02') return true;

    const message = String(error?.original?.message || error?.message || '').toLowerCase();
    return message.includes('current transaction is aborted') || message.includes('foreign key');
  }

  #toFailure(partnerId, error) {
    if (error instanceof PartnerNotFoundError || error?.code === 'PARTNER_NOT_FOUND') {
      return {
        id: partnerId,
        code: 'PARTNER_NOT_FOUND',
        reason: error?.message || 'Partner not found'
      };
    }

    if (this.#isDeleteBlockedError(error)) {
      return {
        id: partnerId,
        code: 'PARTNER_DELETE_BLOCKED',
        reason: 'Partner cannot be deleted because it is referenced by other records'
      };
    }

    if (error instanceof AppError && error.statusCode < 500) {
      return {
        id: partnerId,
        code: error.code || 'PARTNER_DELETE_FAILED',
        reason: error.message || 'Partner delete failed'
      };
    }

    return null;
  }

  async #deleteSingle({ partnerId, organizationId, deletedBy }) {
    const { partner } = await this._unitOfWork.run(async (transaction) => {
      const partner = await this._repo.findPartnerByIdAndOrg(partnerId, organizationId, { transaction });
      if (!partner) throw new PartnerNotFoundError();

      const deletedCount = await this._repo.softDeletePartner(
        partnerId,
        organizationId,
        { updatedBy: deletedBy },
        { transaction }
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
        { transaction }
      );

      return { partner };
    });

    await this._eventBus.publish(PartnerEvents.partnerDeleted(partner));
  }

  async execute({ partnerIds, organizationId, deletedBy }) {
    const requestedIds = Array.isArray(partnerIds) ? partnerIds.map((id) => Number(id)) : [];
    const deletedIds = [];
    const failed = [];

    for (const partnerId of requestedIds) {
      try {
        await this.#deleteSingle({ partnerId, organizationId, deletedBy });
        deletedIds.push(partnerId);
      } catch (error) {
        const failure = this.#toFailure(partnerId, error);
        if (!failure) throw error;
        failed.push(failure);
      }
    }

    return {
      summary: {
        requested: requestedIds.length,
        deleted: deletedIds.length,
        failed: failed.length
      },
      deletedIds,
      failed
    };
  }
}
