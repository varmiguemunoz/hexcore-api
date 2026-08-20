import { unwrapPrismaClient } from '../../../shared/infrastructure/database/prisma/prisma-transaction-context.js';

export const getPrismaClient = (prisma, transaction) => unwrapPrismaClient(transaction) ?? prisma;

export const DEFAULT_LIST_ORDER_BY = [{ createdAt: 'desc' }, { id: 'desc' }];
