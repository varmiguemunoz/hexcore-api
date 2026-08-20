import { Prisma } from '@prisma/client';
import { SOFT_DELETE_MODELS } from './soft-delete-models.js';

const INTERCEPTED_OPERATIONS = new Set(['findMany', 'findFirst', 'count', 'updateMany']);

export const softDeleteExtension = Prisma.defineExtension({
  name: 'softDelete',
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        if (SOFT_DELETE_MODELS.has(model) && INTERCEPTED_OPERATIONS.has(operation)) {
          const where = args.where ?? {};

          if (!Object.prototype.hasOwnProperty.call(where, 'deletedAt')) {
            args = { ...args, where: { ...where, deletedAt: null } };
          }
        }

        return query(args);
      }
    }
  }
});
