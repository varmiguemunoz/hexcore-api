export function unwrapPrismaClient(transactionContext) {
  if (!transactionContext) return null;
  if (Object.prototype.hasOwnProperty.call(transactionContext, 'ormTransaction')) {
    return transactionContext.ormTransaction ?? null;
  }
  return transactionContext;
}

export function normalizePrismaOptions(options = {}) {
  if (!options || typeof options !== 'object') return options;
  if (!Object.prototype.hasOwnProperty.call(options, 'transaction')) return options;

  return {
    ...options,
    transaction: unwrapPrismaClient(options.transaction)
  };
}

export function withPrismaTransaction(args = {}) {
  if (!args || typeof args !== 'object') return args;
  if (!Object.prototype.hasOwnProperty.call(args, 'transaction')) return args;

  return {
    ...args,
    transaction: unwrapPrismaClient(args.transaction)
  };
}
