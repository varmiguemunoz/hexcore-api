import { UNIT_OF_WORK_PORT_METHODS } from '../../domain/unit-of-work.port.js';

export class UnitOfWork {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async run(work) {
    return this._prisma.$transaction(async (transactionClient) => {
      return work({ ormTransaction: transactionClient });
    });
  }
}

UNIT_OF_WORK_PORT_METHODS.forEach((method) => {
  if (typeof UnitOfWork.prototype[method] !== 'function') {
    throw new Error(`UnitOfWork does not implement port method: ${method}`);
  }
});
