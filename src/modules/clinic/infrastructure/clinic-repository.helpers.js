import { unwrapPrismaClient } from '../../../shared/infrastructure/database/prisma/prisma-transaction-context.js';

export const getPrismaClient = (prisma, transaction) => unwrapPrismaClient(transaction) ?? prisma;
